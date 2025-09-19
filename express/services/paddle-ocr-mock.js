class PaddleOCR {
  constructor() {
    this.model = "PaddleOCR-v2.6"
    this.languages = ["ru", "en", "kk"]
  }

  async detectText(frame) {
    console.log("[v0] PaddleOCR: Detecting text in frame...")

    // Simulate processing time
    await new Promise((resolve) => setTimeout(resolve, 500))

    // Mock OCR results with Russian text
    const mockTexts = [
      {
        texts: [
          { text: "Задачи на неделю", confidence: 0.95, bbox: [100, 50, 300, 80] },
          { text: "1. Презентация", confidence: 0.92, bbox: [120, 100, 250, 120] },
          { text: "2. API интеграция", confidence: 0.89, bbox: [120, 130, 280, 150] },
        ],
        confidence: 0.92,
      },
      {
        texts: [
          { text: "Jira Dashboard", confidence: 0.94, bbox: [50, 20, 200, 50] },
          { text: "CRM-123: Новая задача", confidence: 0.91, bbox: [60, 80, 300, 100] },
          { text: "Статус: В работе", confidence: 0.88, bbox: [60, 110, 180, 130] },
        ],
        confidence: 0.91,
      },
      {
        texts: [], // Empty frame
        confidence: 0,
      },
    ]

    return mockTexts[Math.floor(Math.random() * mockTexts.length)]
  }
}

module.exports = { PaddleOCR }
