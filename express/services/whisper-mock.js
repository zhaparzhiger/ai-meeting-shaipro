class Whisper {
  constructor() {
    this.model = "whisper-large-v3"
    this.languages = ["ru", "en", "kk"]
  }

  async transcribe(audioPath) {
    console.log("[v0] Whisper: Transcribing audio...")

    // Simulate processing time
    await new Promise((resolve) => setTimeout(resolve, 2000))

    // Mock transcript with Russian content
    const mockTranscripts = [
      {
        text: "Привет всем! Сегодня нам нужно обсудить несколько важных задач. Жигер, тебе нужно подготовить презентацию к пятнице. Адиль, займись интеграцией с Shai Pro API. Также не забудьте проверить статус текущих задач в Jira.",
        segments: [
          { start: 0, end: 5, text: "Привет всем!" },
          { start: 5, end: 15, text: "Сегодня нам нужно обсудить несколько важных задач." },
          { start: 15, end: 25, text: "Жигер, тебе нужно подготовить презентацию к пятнице." },
          { start: 25, end: 35, text: "Адиль, займись интеграцией с Shai Pro API." },
        ],
        duration: 35,
        language: "ru",
      },
      {
        text: "Нужно сходить в магазин за продуктами. Купить хлеб, молоко и яйца. После этого зайти домой и подготовить отчет для руководства.",
        segments: [
          { start: 0, end: 8, text: "Нужно сходить в магазин за продуктами." },
          { start: 8, end: 15, text: "Купить хлеб, молоко и яйца." },
          { start: 15, end: 25, text: "После этого зайти домой и подготовить отчет для руководства." },
        ],
        duration: 25,
        language: "ru",
      },
    ]

    return mockTranscripts[Math.floor(Math.random() * mockTranscripts.length)]
  }
}

module.exports = { Whisper }
