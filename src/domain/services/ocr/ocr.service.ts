// src/domain/services/ocr/ocr.service.ts

import { createWorker } from 'tesseract.js'
import type { Worker } from 'tesseract.js'

// Initialize an OCR worker.
export async function createOCRWorker(): Promise<Worker> {
  return createWorker('eng')
}

// Recognize text from an image using an existing OCR worker.
export async function recognizeText(
  worker: Worker,
  image: HTMLCanvasElement,
): Promise<string> {
  const result = await worker.recognize(image)

  return result.data.text.trim()
}
