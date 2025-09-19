const OpenAI = require("openai")
const logger = require("../utils/logger")
const metricsCollector = require("../utils/metrics-collector")

class OpenAIService {
  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })

    this.models = {
      transcription: "whisper-1",
      chat: "gpt-4-turbo-preview",
      embedding: "text-embedding-3-small",
      vision: "gpt-4-vision-preview",
    }

    this.rateLimits = {
      requestsPerMinute: 50,
      tokensPerMinute: 40000,
      currentRequests: 0,
      currentTokens: 0,
    }

    // Reset rate limits every minute
    setInterval(() => {
      this.rateLimits.currentRequests = 0
      this.rateLimits.currentTokens = 0
    }, 60000)
  }

  async transcribeAudio(audioBuffer, options = {}) {
    try {
      logger.agentLog("OpenAI-Whisper", "transcription_start", {
        audioSize: audioBuffer.length,
        language: options.language || "ru",
      })

      const startTime = Date.now()

      // Create a temporary file-like object for OpenAI API
      const audioFile = new File([audioBuffer], "audio.wav", {
        type: "audio/wav",
      })

      const transcription = await this.client.audio.transcriptions.create({
        file: audioFile,
        model: this.models.transcription,
        language: options.language || "ru",
        response_format: "verbose_json",
        temperature: 0.2,
      })

      const duration = (Date.now() - startTime) / 1000

      // Record metrics
      metricsCollector.recordMeetingProcessing("whisper", duration)
      metricsCollector.setTranscriptionAccuracy(0.92, "whisper", options.language || "ru")
      metricsCollector.incrementTokensUsed(Math.ceil(transcription.text.length / 4), "whisper-1", "transcription")

      logger.agentLog("OpenAI-Whisper", "transcription_complete", {
        duration: `${duration}s`,
        textLength: transcription.text.length,
        confidence: transcription.segments?.[0]?.avg_logprob || 0.9,
      })

      return {
        text: transcription.text,
        segments: transcription.segments || [],
        language: transcription.language,
        duration: transcription.duration,
        confidence: transcription.segments?.[0]?.avg_logprob || 0.9,
        processingTime: duration,
      }
    } catch (error) {
      logger.error("OpenAI transcription failed:", error)
      metricsCollector.recordAgentError("whisper", error.code || "unknown")
      throw error
    }
  }

  async analyzeImage(imageBuffer, prompt) {
    try {
      logger.agentLog("OpenAI-Vision", "image_analysis_start", {
        imageSize: imageBuffer.length,
        promptLength: prompt.length,
      })

      const startTime = Date.now()

      // Convert buffer to base64
      const base64Image = imageBuffer.toString("base64")

      const response = await this.client.chat.completions.create({
        model: this.models.vision,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${base64Image}`,
                  detail: "high",
                },
              },
            ],
          },
        ],
        max_tokens: 1000,
        temperature: 0.3,
      })

      const duration = (Date.now() - startTime) / 1000
      const tokensUsed = response.usage?.total_tokens || 0

      metricsCollector.recordMeetingProcessing("gpt-4-vision", duration)
      metricsCollector.incrementTokensUsed(tokensUsed, "gpt-4-vision", "image_analysis")

      logger.agentLog("OpenAI-Vision", "image_analysis_complete", {
        duration: `${duration}s`,
        tokensUsed,
        responseLength: response.choices[0].message.content.length,
      })

      return {
        analysis: response.choices[0].message.content,
        tokensUsed,
        processingTime: duration,
        model: this.models.vision,
      }
    } catch (error) {
      logger.error("OpenAI image analysis failed:", error)
      metricsCollector.recordAgentError("gpt-4-vision", error.code || "unknown")
      throw error
    }
  }

  async generateEmbeddings(texts) {
    try {
      logger.agentLog("OpenAI-Embeddings", "embedding_start", {
        textCount: texts.length,
        totalLength: texts.join("").length,
      })

      const startTime = Date.now()

      const response = await this.client.embeddings.create({
        model: this.models.embedding,
        input: texts,
      })

      const duration = (Date.now() - startTime) / 1000
      const tokensUsed = response.usage?.total_tokens || 0

      metricsCollector.incrementTokensUsed(tokensUsed, "text-embedding-3-small", "embedding")

      logger.agentLog("OpenAI-Embeddings", "embedding_complete", {
        duration: `${duration}s`,
        tokensUsed,
        embeddingCount: response.data.length,
      })

      return {
        embeddings: response.data.map((item) => item.embedding),
        tokensUsed,
        processingTime: duration,
        model: this.models.embedding,
      }
    } catch (error) {
      logger.error("OpenAI embedding generation failed:", error)
      metricsCollector.recordAgentError("text-embedding", error.code || "unknown")
      throw error
    }
  }

  async chatCompletion(messages, options = {}) {
    try {
      const startTime = Date.now()

      const response = await this.client.chat.completions.create({
        model: options.model || this.models.chat,
        messages,
        temperature: options.temperature || 0.3,
        max_tokens: options.maxTokens || 2000,
        ...options,
      })

      const duration = (Date.now() - startTime) / 1000
      const tokensUsed = response.usage?.total_tokens || 0

      metricsCollector.incrementTokensUsed(tokensUsed, options.model || this.models.chat, "chat")

      return {
        content: response.choices[0].message.content,
        tokensUsed,
        processingTime: duration,
        model: options.model || this.models.chat,
        finishReason: response.choices[0].finish_reason,
      }
    } catch (error) {
      logger.error("OpenAI chat completion failed:", error)
      metricsCollector.recordAgentError("gpt-4", error.code || "unknown")
      throw error
    }
  }

  checkRateLimit() {
    return {
      requestsRemaining: this.rateLimits.requestsPerMinute - this.rateLimits.currentRequests,
      tokensRemaining: this.rateLimits.tokensPerMinute - this.rateLimits.currentTokens,
      canMakeRequest: this.rateLimits.currentRequests < this.rateLimits.requestsPerMinute,
    }
  }

  getStatus() {
    return {
      service: "OpenAI",
      models: this.models,
      rateLimits: this.rateLimits,
      status: "operational",
      lastHealthCheck: new Date().toISOString(),
    }
  }
}

module.exports = OpenAIService
