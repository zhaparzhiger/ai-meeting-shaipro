const { LLaMAModel } = require("../services/llama-mock")

class TaskExtractorAgent {
  constructor() {
    this.llm = new LLaMAModel()
    this.status = "ready"
    this.metrics = {
      extractedTasks: 0,
      confidence: 0.87,
      falsePositives: 0.08,
    }
  }

  async extractTasks(transcript, ocrData) {
    console.log("[v0] Task Extractor: Analyzing content with LLaMA...")
    this.status = "processing"

    try {
      // Combine transcript and OCR data
      const combinedText = this.combineInputs(transcript, ocrData)

      // Extract tasks using RAG + NLP
      const tasks = await this.llm.extractActionItems(combinedText)

      // Filter and score tasks
      const filteredTasks = await this.filterTasks(tasks)

      this.metrics.extractedTasks += filteredTasks.length
      this.status = "ready"

      return {
        tasks: filteredTasks,
        rawTasks: tasks,
        confidence: this.calculateOverallConfidence(filteredTasks),
      }
    } catch (error) {
      this.status = "error"
      throw error
    }
  }

  combineInputs(transcript, ocrData) {
    let combined = transcript.text || ""

    if (ocrData && ocrData.detectedTexts) {
      const ocrTexts = ocrData.detectedTexts.flatMap((frame) => frame.texts).join(" ")
      combined += "\n\nТекст с экрана: " + ocrTexts
    }

    return combined
  }

  async filterTasks(tasks) {
    // Simulate NLP filtering
    return tasks
      .filter((task) => {
        // Filter out noise and low-confidence tasks
        return task.confidence > 0.6 && task.text.length > 10 && !this.isNoise(task.text)
      })
      .map((task) => ({
        ...task,
        priority: this.determinePriority(task.text),
        assignee: this.suggestAssignee(task.text),
        dueDate: this.extractDueDate(task.text),
      }))
  }

  isNoise(text) {
    const noisePatterns = [/^(хм|ну|да|нет|ок|окей)$/i, /^(спасибо|пожалуйста)$/i, /^.{1,3}$/]
    return noisePatterns.some((pattern) => pattern.test(text))
  }

  determinePriority(text) {
    if (/срочно|важно|критично/i.test(text)) return "High"
    if (/можно|когда-нибудь|не спешно/i.test(text)) return "Low"
    return "Medium"
  }

  suggestAssignee(text) {
    if (/жигер/i.test(text)) return "Жигер Жапар"
    if (/адиль/i.test(text)) return "Тулеубаев Адиль"
    return null
  }

  extractDueDate(text) {
    const datePatterns = [/до (\d{1,2}) (\w+)/i, /к (\w+)/i, /завтра|послезавтра/i]

    // Simplified date extraction
    for (const pattern of datePatterns) {
      if (pattern.test(text)) {
        return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      }
    }
    return null
  }

  calculateOverallConfidence(tasks) {
    if (tasks.length === 0) return 0
    return tasks.reduce((sum, task) => sum + task.confidence, 0) / tasks.length
  }

  getStatus() {
    return {
      status: this.status,
      metrics: this.metrics,
      model: "LLaMA-2-13B",
      technique: "RAG + NLP",
    }
  }
}

module.exports = TaskExtractorAgent
