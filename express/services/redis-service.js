const Redis = require("ioredis")
const logger = require("../utils/logger")

class RedisService {
  constructor() {
    this.client = new Redis({
      host: process.env.REDIS_HOST || "localhost",
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD,
      retryDelayOnFailover: 100,
      maxRetriesPerRequest: 3,
      lazyConnect: true,
    })

    this.subscriber = new Redis({
      host: process.env.REDIS_HOST || "localhost",
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD,
    })

    this.setupEventHandlers()
  }

  setupEventHandlers() {
    this.client.on("connect", () => {
      logger.info("Redis client connected")
    })

    this.client.on("error", (error) => {
      logger.error("Redis client error:", error)
    })

    this.client.on("ready", () => {
      logger.info("Redis client ready")
    })
  }

  // Cache management
  async set(key, value, ttl = 3600) {
    try {
      const serialized = JSON.stringify(value)
      if (ttl) {
        await this.client.setex(key, ttl, serialized)
      } else {
        await this.client.set(key, serialized)
      }
      return true
    } catch (error) {
      logger.error("Redis SET error:", error)
      return false
    }
  }

  async get(key) {
    try {
      const value = await this.client.get(key)
      return value ? JSON.parse(value) : null
    } catch (error) {
      logger.error("Redis GET error:", error)
      return null
    }
  }

  async del(key) {
    try {
      return await this.client.del(key)
    } catch (error) {
      logger.error("Redis DEL error:", error)
      return 0
    }
  }

  // Queue management for agent tasks
  async pushToQueue(queueName, task) {
    try {
      const taskData = {
        id: require("uuid").v4(),
        data: task,
        timestamp: Date.now(),
        status: "pending",
      }

      await this.client.lpush(queueName, JSON.stringify(taskData))
      logger.info(`Task pushed to queue: ${queueName}`, { taskId: taskData.id })
      return taskData.id
    } catch (error) {
      logger.error("Queue push error:", error)
      throw error
    }
  }

  async popFromQueue(queueName, timeout = 10) {
    try {
      const result = await this.client.brpop(queueName, timeout)
      if (result) {
        const [queue, taskJson] = result
        const task = JSON.parse(taskJson)
        logger.info(`Task popped from queue: ${queueName}`, { taskId: task.id })
        return task
      }
      return null
    } catch (error) {
      logger.error("Queue pop error:", error)
      return null
    }
  }

  async getQueueLength(queueName) {
    try {
      return await this.client.llen(queueName)
    } catch (error) {
      logger.error("Queue length error:", error)
      return 0
    }
  }

  // Agent state management
  async setAgentState(agentId, state) {
    const key = `agent:${agentId}:state`
    return await this.set(key, state, 300) // 5 minutes TTL
  }

  async getAgentState(agentId) {
    const key = `agent:${agentId}:state`
    return await this.get(key)
  }

  // Meeting session management
  async createMeetingSession(meetingId, data) {
    const key = `meeting:${meetingId}`
    return await this.set(
      key,
      {
        ...data,
        createdAt: Date.now(),
        status: "processing",
      },
      7200,
    ) // 2 hours TTL
  }

  async updateMeetingSession(meetingId, updates) {
    const key = `meeting:${meetingId}`
    const existing = await this.get(key)
    if (existing) {
      return await this.set(
        key,
        {
          ...existing,
          ...updates,
          updatedAt: Date.now(),
        },
        7200,
      )
    }
    return false
  }

  async getMeetingSession(meetingId) {
    const key = `meeting:${meetingId}`
    return await this.get(key)
  }

  // Pub/Sub for real-time updates
  async publish(channel, message) {
    try {
      await this.client.publish(channel, JSON.stringify(message))
      logger.info(`Message published to channel: ${channel}`)
    } catch (error) {
      logger.error("Publish error:", error)
    }
  }

  async subscribe(channel, callback) {
    try {
      await this.subscriber.subscribe(channel)
      this.subscriber.on("message", (receivedChannel, message) => {
        if (receivedChannel === channel) {
          try {
            const parsed = JSON.parse(message)
            callback(parsed)
          } catch (error) {
            logger.error("Message parse error:", error)
          }
        }
      })
      logger.info(`Subscribed to channel: ${channel}`)
    } catch (error) {
      logger.error("Subscribe error:", error)
    }
  }

  // Health check
  async ping() {
    try {
      const result = await this.client.ping()
      return result === "PONG"
    } catch (error) {
      logger.error("Redis ping error:", error)
      return false
    }
  }

  async getStats() {
    try {
      const info = await this.client.info()
      const memory = await this.client.info("memory")

      return {
        connected: this.client.status === "ready",
        uptime: this.extractInfoValue(info, "uptime_in_seconds"),
        connectedClients: this.extractInfoValue(info, "connected_clients"),
        usedMemory: this.extractInfoValue(memory, "used_memory_human"),
        totalCommands: this.extractInfoValue(info, "total_commands_processed"),
      }
    } catch (error) {
      logger.error("Redis stats error:", error)
      return null
    }
  }

  extractInfoValue(info, key) {
    const match = info.match(new RegExp(`${key}:(.+)`))
    return match ? match[1].trim() : "unknown"
  }

  async disconnect() {
    await this.client.disconnect()
    await this.subscriber.disconnect()
    logger.info("Redis connections closed")
  }
}

module.exports = new RedisService()
