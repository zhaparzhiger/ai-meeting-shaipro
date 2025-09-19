const { Whisper } = require("../services/whisper-mock")

class SpeechAgent {
  constructor() {
    this.whisper = new Whisper()
    this.status = "ready"
    this.metrics = {
      wer: 0.05, // Word Error Rate
      processedMinutes: 0,
      accuracy: 0.95,
    }
  }

  async processAudio(audioPath) {
    console.log("[v0] Speech Agent: Processing audio with Whisper...")
    this.status = "processing"

    try {
      // Simulate Whisper processing
      const transcript = await this.whisper.transcribe(audioPath)

      // Post-processing: correct names and technical terms
      const correctedTranscript = await this.postProcess(transcript)

      this.metrics.processedMinutes += transcript.duration || 5
      this.status = "ready"

      return {
        transcript: correctedTranscript,
        confidence: 0.92,
        language: "ru",
        segments: transcript.segments || [],
      }
    } catch (error) {
      this.status = "error"
      throw error
    }
  }

  async postProcess(transcript) {
    // Simulate name and technical term correction
    const corrections = {
      жигер: "Жигер",
      адиль: "Адиль",
      джира: "Jira",
      зум: "Zoom",
    }

    let corrected = transcript.text || transcript
    Object.entries(corrections).forEach(([wrong, right]) => {
      corrected = corrected.replace(new RegExp(wrong, "gi"), right)
    })

    return {
      ...transcript,
      text: corrected,
      corrected: true,
    }
  }

  getStatus() {
    return {
      status: this.status,
      metrics: this.metrics,
      model: "Whisper-large-v3",
      language: "multilingual",
    }
  }
}

module.exports = SpeechAgent
