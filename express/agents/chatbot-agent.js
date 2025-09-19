const { LLaMAModel } = require("../services/llama-mock")

class ChatBotAgent {
  constructor() {
    this.llm = new LLaMAModel()
    this.status = "ready"
    this.conversations = new Map()
    this.metrics = {
      messagesProcessed: 0,
      averageResponseTime: 1200,
      satisfactionScore: 4.2,
    }
  }

  async processMessage(message, context = {}) {
    console.log("[v0] ChatBot: Processing user message...")
    this.status = "thinking"

    try {
      const conversationId = context.conversationId || "default"
      const conversation = this.getConversation(conversationId)

      // Add user message to conversation
      conversation.messages.push({
        role: "user",
        content: message,
        timestamp: new Date(),
      })

      // Generate response based on context
      const response = await this.generateResponse(message, conversation, context)

      // Add bot response to conversation
      conversation.messages.push({
        role: "assistant",
        content: response,
        timestamp: new Date(),
      })

      this.metrics.messagesProcessed++
      this.status = "ready"

      return {
        response,
        conversationId,
        suggestions: this.generateSuggestions(message, context),
      }
    } catch (error) {
      this.status = "error"
      throw error
    }
  }

  getConversation(conversationId) {
    if (!this.conversations.has(conversationId)) {
      this.conversations.set(conversationId, {
        id: conversationId,
        messages: [],
        context: {},
      })
    }
    return this.conversations.get(conversationId)
  }

  async generateResponse(message, conversation, context) {
    // Simulate different types of responses based on message content

    if (this.isTaskQuery(message)) {
      return await this.handleTaskQuery(message, context)
    }

    if (this.isStatusQuery(message)) {
      return await this.handleStatusQuery(message, context)
    }

    if (this.isUnclearTask(message)) {
      return await this.handleUnclearTask(message, context)
    }

    // General conversation
    return await this.llm.generateResponse(message, {
      conversation: conversation.messages,
      context: context,
    })
  }

  isTaskQuery(message) {
    const taskKeywords = ["задач", "task", "дедлайн", "deadline", "статус"]
    return taskKeywords.some((keyword) => message.toLowerCase().includes(keyword))
  }

  isStatusQuery(message) {
    const statusKeywords = ["статус", "status", "как дела", "progress"]
    return statusKeywords.some((keyword) => message.toLowerCase().includes(keyword))
  }

  isUnclearTask(message) {
    return message.includes("неясно") || message.includes("уточнить")
  }

  async handleTaskQuery(message, context) {
    // Mock task information
    const mockTasks = [
      "Подготовить презентацию для жюри",
      "Интегрировать Shai Pro API",
      "Оптимизировать агентный пайплайн",
    ]

    return `Вот ваши текущие задачи:\n${mockTasks.map((task, i) => `${i + 1}. ${task}`).join("\n")}\n\nНужна помощь с какой-то конкретной задачей?`
  }

  async handleStatusQuery(message, context) {
    return (
      `Система работает стабильно! 📊\n\n` +
      `• Обработано встреч: 47\n` +
      `• Создано задач: 156\n` +
      `• Точность ASR: 95%\n` +
      `• Точность OCR: 94%\n\n` +
      `Все агенты активны и готовы к работе.`
    )
  }

  async handleUnclearTask(message, context) {
    return (
      `Понял, что задача требует уточнения. Давайте разберем по пунктам:\n\n` +
      `1. Что именно нужно сделать?\n` +
      `2. Кто должен выполнить?\n` +
      `3. Какой дедлайн?\n` +
      `4. Есть ли зависимости от других задач?\n\n` +
      `Ответьте на эти вопросы, и я создам четкую задачу в Jira.`
    )
  }

  generateSuggestions(message, context) {
    const suggestions = [
      "Показать статус всех агентов",
      "Создать новую задачу",
      "Посмотреть последние встречи",
      "Проверить очередь задач",
    ]

    return suggestions.slice(0, 3) // Return top 3 suggestions
  }

  getStatus() {
    return {
      status: this.status,
      metrics: this.metrics,
      activeConversations: this.conversations.size,
      model: "LLaMA-2-Chat-13B",
      capabilities: ["Task clarification", "Status reporting", "Meeting summaries", "Deadline reminders"],
    }
  }
}

module.exports = ChatBotAgent
