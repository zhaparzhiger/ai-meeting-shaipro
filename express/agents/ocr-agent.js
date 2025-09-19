const { PaddleOCR } = require("../services/paddle-ocr-mock")

class OCRAgent {
  constructor() {
    this.paddleOCR = new PaddleOCR()
    this.status = "ready"
    this.metrics = {
      accuracy: 0.94,
      processedFrames: 0,
      detectedTexts: 0,
    }
  }

  async processFrames(frames) {
    console.log("[v0] OCR Agent: Processing frames with PaddleOCR...")
    this.status = "processing"

    try {
      const results = []

      for (const frame of frames) {
        const ocrResult = await this.paddleOCR.detectText(frame)
        if (ocrResult.texts.length > 0) {
          results.push({
            frame: frame.timestamp,
            texts: ocrResult.texts,
            confidence: ocrResult.confidence,
          })
        }
      }

      this.metrics.processedFrames += frames.length
      this.metrics.detectedTexts += results.reduce((sum, r) => sum + r.texts.length, 0)
      this.status = "ready"

      return {
        detectedTexts: results,
        totalFrames: frames.length,
        textFrames: results.length,
      }
    } catch (error) {
      this.status = "error"
      throw error
    }
  }

  getStatus() {
    return {
      status: this.status,
      metrics: this.metrics,
      model: "PaddleOCR-v2.6",
      languages: ["ru", "en", "kk"],
    }
  }
}

module.exports = OCRAgent
