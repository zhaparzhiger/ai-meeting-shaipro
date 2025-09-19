class JiraAPI {
  constructor() {
    this.baseUrl = process.env.JIRA_BASE_URL || "https://demo.atlassian.net"
    this.auth = {
      email: process.env.JIRA_EMAIL || "demo@example.com",
      token: process.env.JIRA_API_TOKEN || "mock_token",
    }
  }

  async createIssue(issueData) {
    console.log("[v0] Jira API: Creating issue...")

    // Simulate API call delay
    await new Promise((resolve) => setTimeout(resolve, 800))

    // Mock successful issue creation
    const issueKey = `${issueData.fields.project.key}-${Math.floor(Math.random() * 1000)}`

    return {
      key: issueKey,
      id: String(Math.floor(Math.random() * 100000)),
      self: `${this.baseUrl}/rest/api/3/issue/${issueKey}`,
      fields: {
        summary: issueData.fields.summary,
        status: { name: "To Do" },
        assignee: issueData.fields.assignee,
        created: new Date().toISOString(),
      },
    }
  }

  async addAttachment(issueKey, attachment) {
    console.log(`[v0] Jira API: Adding attachment to ${issueKey}...`)

    // Simulate attachment upload
    await new Promise((resolve) => setTimeout(resolve, 500))

    return {
      id: String(Math.floor(Math.random() * 10000)),
      filename: attachment.name,
      size: Math.floor(Math.random() * 1000000),
      mimeType: "image/jpeg",
      created: new Date().toISOString(),
    }
  }

  async getProjects() {
    return [
      { key: "CRM", name: "CRM System", id: "10001" },
      { key: "LEARNJIRA", name: "Learn Jira", id: "10002" },
      { key: "QQUP", name: "QQUP Project", id: "10003" },
    ]
  }
}

module.exports = { JiraAPI }
