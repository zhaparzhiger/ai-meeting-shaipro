const { JiraAPI } = require("../services/jira-mock")

class JiraAgent {
  constructor() {
    this.jiraAPI = new JiraAPI()
    this.status = "ready"
    this.queue = []
    this.metrics = {
      createdTasks: 0,
      failedTasks: 0,
      queueSize: 0,
    }
  }

  async createTasks(tasks, meetingContext) {
    console.log("[v0] Jira Agent: Creating tasks in Jira...")
    this.status = "processing"

    try {
      const results = []

      for (const task of tasks) {
        try {
          const jiraTask = await this.createJiraIssue(task, meetingContext)
          results.push({
            success: true,
            task: jiraTask,
            originalTask: task,
          })
          this.metrics.createdTasks++
        } catch (error) {
          console.error("[v0] Failed to create Jira task:", error)

          // Add to queue for retry
          this.queue.push({ task, meetingContext, retries: 0 })
          this.metrics.failedTasks++

          results.push({
            success: false,
            error: error.message,
            originalTask: task,
          })
        }
      }

      this.metrics.queueSize = this.queue.length
      this.status = "ready"

      return results
    } catch (error) {
      this.status = "error"
      throw error
    }
  }

  async createJiraIssue(task, meetingContext) {
    const issueData = {
      fields: {
        project: { key: "CRM" },
        summary: task.text,
        description: this.buildDescription(task, meetingContext),
        issuetype: { name: "Task" },
        priority: { name: task.priority || "Medium" },
        assignee: task.assignee ? { displayName: task.assignee } : null,
        duedate: task.dueDate ? task.dueDate.split("T")[0] : null,
      },
    }

    const jiraIssue = await this.jiraAPI.createIssue(issueData)

    // Add attachments if available
    if (meetingContext.screenshots) {
      await this.addAttachments(jiraIssue.key, meetingContext.screenshots)
    }

    return jiraIssue
  }

  buildDescription(task, meetingContext) {
    let description = `Задача извлечена из встречи автоматически.\n\n`
    description += `**Контекст:** ${task.context || "Не указан"}\n`
    description += `**Уверенность:** ${Math.round(task.confidence * 100)}%\n\n`

    if (meetingContext.meetingId) {
      description += `**ID встречи:** ${meetingContext.meetingId}\n`
    }

    if (meetingContext.transcript) {
      description += `\n**Фрагмент транскрипта:**\n${task.transcriptSegment || "Не доступен"}`
    }

    return description
  }

  async addAttachments(issueKey, screenshots) {
    for (const screenshot of screenshots) {
      try {
        await this.jiraAPI.addAttachment(issueKey, screenshot)
      } catch (error) {
        console.error("[v0] Failed to add attachment:", error)
      }
    }
  }

  async processQueue() {
    // Process failed tasks from queue
    const toProcess = this.queue.splice(0, 5) // Process 5 at a time

    for (const item of toProcess) {
      try {
        await this.createJiraIssue(item.task, item.meetingContext)
        this.metrics.createdTasks++
      } catch (error) {
        item.retries++
        if (item.retries < 3) {
          this.queue.push(item) // Retry later
        } else {
          this.metrics.failedTasks++
        }
      }
    }

    this.metrics.queueSize = this.queue.length
  }

  getStatus() {
    return {
      status: this.status,
      metrics: this.metrics,
      queueSize: this.queue.length,
      api: "Atlassian REST API v3",
    }
  }
}

module.exports = JiraAgent
