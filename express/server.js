const express = require("express")
const cors = require("cors")
const multer = require("multer")
const path = require("path")

// Import agents
const SpeechAgent = require("./agents/speech-agent")
const OCRAgent = require("./agents/ocr-agent")
const TaskExtractorAgent = require("./agents/task-extractor-agent")
const JiraAgent = require("./agents/jira-agent")
const CoordinatorAgent = require("./agents/coordinator-agent")
const ChatBotAgent = require("./agents/chatbot-agent")

// Import MCP
const MCPConnector = require("./mcp/mcp-connector")

const app = express()
const upload = multer({ dest: "uploads/" })

app.use(cors())
app.use(express.json())
app.use(express.static("public"))

// Initialize agents
const speechAgent = new SpeechAgent()
const ocrAgent = new OCRAgent()
const taskExtractor = new TaskExtractorAgent()
const jiraAgent = new JiraAgent()
const chatBot = new ChatBotAgent()
const coordinator = new CoordinatorAgent({
  speechAgent,
  ocrAgent,
  taskExtractor,
  jiraAgent,
  chatBot,
})

// Initialize MCP
const mcp = new MCPConnector()

// Routes
app.post("/api/process-meeting", upload.single("recording"), async (req, res) => {
  try {
    console.log("[v0] Processing meeting recording...")

    const recordingPath = req.file.path
    const meetingId = `meeting_${Date.now()}`

    // Start agent pipeline through coordinator
    const result = await coordinator.processMeeting({
      recordingPath,
      meetingId,
      metadata: req.body,
    })

    res.json({
      success: true,
      meetingId,
      tasks: result.tasks,
      transcript: result.transcript,
      screenshots: result.screenshots,
    })
  } catch (error) {
    console.error("[v0] Meeting processing error:", error)
    res.status(500).json({ error: error.message })
  }
})

app.get("/api/agents/status", (req, res) => {
  res.json({
    agents: {
      speech: speechAgent.getStatus(),
      ocr: ocrAgent.getStatus(),
      taskExtractor: taskExtractor.getStatus(),
      jira: jiraAgent.getStatus(),
      chatbot: chatBot.getStatus(),
      coordinator: coordinator.getStatus(),
    },
    mcp: mcp.getStatus(),
  })
})

app.post("/api/chat", async (req, res) => {
  try {
    const { message, context } = req.body
    const response = await chatBot.processMessage(message, context)
    res.json({ response })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.get("/api/mcp/connectors", (req, res) => {
  res.json(mcp.getConnectors())
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`[v0] Agent backend running on port ${PORT}`)
  console.log("[v0] Available endpoints:")
  console.log("  POST /api/process-meeting - Process meeting recording")
  console.log("  GET  /api/agents/status - Get agents status")
  console.log("  POST /api/chat - Chat with bot agent")
  console.log("  GET  /api/mcp/connectors - Get MCP connectors")
})
