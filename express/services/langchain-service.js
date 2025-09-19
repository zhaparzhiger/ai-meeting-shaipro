const { ChatOpenAI } = require("@langchain/openai")
const { PromptTemplate } = require("langchain/prompts")
const { LLMChain } = require("langchain/chains")
const { MemoryVectorStore } = require("langchain/vectorstores/memory")
const { OpenAIEmbeddings } = require("@langchain/openai")
const { RecursiveCharacterTextSplitter } = require("langchain/text_splitter")
const { RetrievalQAChain } = require("langchain/chains")
const logger = require("../utils/logger")

class LangChainService {
  constructor() {
    this.llm = new ChatOpenAI({
      modelName: "gpt-4-turbo-preview",
      temperature: 0.3,
      maxTokens: 2000,
      openAIApiKey: process.env.OPENAI_API_KEY,
    })

    this.embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
    })

    this.vectorStore = null
    this.qaChain = null
    this.textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    })

    this.initializeChains()
  }

  async initializeChains() {
    try {
      // Task extraction chain
      this.taskExtractionTemplate = PromptTemplate.fromTemplate(`
        Ты - эксперт по анализу деловых встреч. Проанализируй следующий текст и извлеки все задачи (action items).

        Текст встречи:
        {transcript}

        Дополнительный контекст с экрана:
        {ocrData}

        Инструкции:
        1. Найди все конкретные задачи и поручения
        2. Определи приоритет (High/Medium/Low)
        3. Предложи исполнителя если упоминается
        4. Извлеки дедлайн если есть
        5. Отвечай ТОЛЬКО на русском языке

        Формат ответа (JSON):
        {{
          "tasks": [
            {{
              "title": "Название задачи",
              "description": "Подробное описание",
              "priority": "Medium",
              "assignee": "Имя исполнителя или null",
              "dueDate": "2024-01-15 или null",
              "confidence": 0.85,
              "category": "development/meeting/research/other"
            }}
          ]
        }}
      `)

      this.taskExtractionChain = new LLMChain({
        llm: this.llm,
        prompt: this.taskExtractionTemplate,
      })

      // Meeting summary chain
      this.summaryTemplate = PromptTemplate.fromTemplate(`
        Создай краткое резюме встречи на русском языке:

        Транскрипт: {transcript}
        Контекст: {context}

        Включи:
        - Основные темы обсуждения
        - Принятые решения
        - Ключевые участники
        - Следующие шаги

        Максимум 200 слов.
      `)

      this.summaryChain = new LLMChain({
        llm: this.llm,
        prompt: this.summaryTemplate,
      })

      logger.info("LangChain service initialized successfully")
    } catch (error) {
      logger.error("Failed to initialize LangChain service:", error)
      throw error
    }
  }

  async extractTasks(transcript, ocrData = "") {
    try {
      logger.info("Extracting tasks with LangChain...")

      const result = await this.taskExtractionChain.call({
        transcript: transcript,
        ocrData: ocrData,
      })

      const parsed = JSON.parse(result.text)

      // Add metadata
      const enrichedTasks = parsed.tasks.map((task) => ({
        ...task,
        id: require("uuid").v4(),
        extractedAt: new Date().toISOString(),
        source: "langchain-gpt4",
        metadata: {
          transcriptLength: transcript.length,
          ocrDataLength: ocrData.length,
          processingTime: Date.now(),
        },
      }))

      return {
        tasks: enrichedTasks,
        totalTasks: enrichedTasks.length,
        averageConfidence: enrichedTasks.reduce((sum, t) => sum + t.confidence, 0) / enrichedTasks.length,
      }
    } catch (error) {
      logger.error("Task extraction failed:", error)
      throw error
    }
  }

  async generateSummary(transcript, context = "") {
    try {
      const result = await this.summaryChain.call({
        transcript: transcript,
        context: context,
      })

      return {
        summary: result.text,
        generatedAt: new Date().toISOString(),
        wordCount: result.text.split(" ").length,
      }
    } catch (error) {
      logger.error("Summary generation failed:", error)
      throw error
    }
  }

  async createKnowledgeBase(documents) {
    try {
      const docs = await this.textSplitter.createDocuments(documents)
      this.vectorStore = await MemoryVectorStore.fromDocuments(docs, this.embeddings)

      this.qaChain = RetrievalQAChain.fromLLM(this.llm, this.vectorStore.asRetriever())

      logger.info(`Knowledge base created with ${docs.length} document chunks`)
      return true
    } catch (error) {
      logger.error("Knowledge base creation failed:", error)
      return false
    }
  }

  async queryKnowledgeBase(question) {
    if (!this.qaChain) {
      throw new Error("Knowledge base not initialized")
    }

    try {
      const result = await this.qaChain.call({
        query: question,
      })

      return {
        answer: result.text,
        confidence: 0.8, // Mock confidence
        sources: [], // Would contain source documents
      }
    } catch (error) {
      logger.error("Knowledge base query failed:", error)
      throw error
    }
  }

  getMetrics() {
    return {
      model: "gpt-4-turbo-preview",
      framework: "LangChain",
      vectorStore: this.vectorStore ? "initialized" : "not_initialized",
      chains: ["task_extraction", "summary", "qa"],
      status: "operational",
    }
  }
}

module.exports = LangChainService
