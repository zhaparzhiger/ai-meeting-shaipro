const winston = require("winston")
const path = require("path")

// Custom format for structured logging
const customFormat = winston.format.combine(
  winston.format.timestamp({
    format: "YYYY-MM-DD HH:mm:ss",
  }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    return JSON.stringify({
      timestamp,
      level,
      message,
      ...meta,
      service: "ai-meeting-agent",
      version: "1.0.0",
    })
  }),
)

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: customFormat,
  defaultMeta: {
    service: "ai-meeting-agent",
    environment: process.env.NODE_ENV || "development",
  },
  transports: [
    // Write all logs with importance level of `error` or less to `error.log`
    new winston.transports.File({
      filename: path.join(__dirname, "../logs/error.log"),
      level: "error",
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),

    // Write all logs with importance level of `info` or less to `combined.log`
    new winston.transports.File({
      filename: path.join(__dirname, "../logs/combined.log"),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),

    // Write all logs to console
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple(),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
          const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ""
          return `${timestamp} [${level}]: ${message} ${metaStr}`
        }),
      ),
    }),
  ],
})

// Create logs directory if it doesn't exist
const fs = require("fs")
const logsDir = path.join(__dirname, "../logs")
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true })
}

// Add request logging middleware
logger.requestLogger = (req, res, next) => {
  const start = Date.now()

  res.on("finish", () => {
    const duration = Date.now() - start
    logger.info("HTTP Request", {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.get("User-Agent"),
      ip: req.ip,
      contentLength: res.get("Content-Length"),
    })
  })

  next()
}

// Agent-specific logging methods
logger.agentLog = (agentName, action, data = {}) => {
  logger.info(`Agent: ${agentName}`, {
    action,
    agent: agentName,
    ...data,
  })
}

logger.metricsLog = (metric, value, labels = {}) => {
  logger.info("Metrics", {
    metric,
    value,
    labels,
    type: "metrics",
  })
}

logger.businessLog = (event, data = {}) => {
  logger.info("Business Event", {
    event,
    ...data,
    type: "business",
  })
}

module.exports = logger
