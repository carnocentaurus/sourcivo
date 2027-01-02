// src/domain/services/document/document.service.ts

import {
  extractPDFPageText,
  hasImageContent,
  renderPDFPage,
  withPDFDocument,
} from '../pdf/pdf.service'
import {
  createOCRWorker,
  recognizeText,
} from '../ocr/ocr.service'
import type { Worker } from 'tesseract.js'

// Processed text from a single PDF page.
export interface ProcessedPDFPage {
  pageNumber: number
  extractedText: string
  ocrText: string | null
  combinedText: string
}

// Complete PDF processing result.
export interface ProcessedPDF {
  totalPages: number
  pages: ProcessedPDFPage[]
}

// Process an uploaded PDF document.
export async function processPDF(file: File): Promise<ProcessedPDF> {
  return withPDFDocument(file, async (pdf) => {
    let worker: Worker | null = null

    try {
      const pages: ProcessedPDFPage[] = []

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber)
        const extractedText = await extractPDFPageText(page)

        const hasImages = await hasImageContent(page)

        let ocrText: string | null = null

        if (!extractedText || hasImages) {
          worker ??= await createOCRWorker()

          const canvas = await renderPDFPage(page)
          
          try {
            ocrText = await recognizeText(worker, canvas)
          } finally {
            canvas.width = 0
            canvas.height = 0
          }
        }

        pages.push({
          pageNumber,
          extractedText,
          ocrText,
          combinedText: extractedText || ocrText || '',
        })
      }

      return {
        totalPages: pdf.numPages,
        pages,
      }
    } finally {
      if (worker) {
        await worker.terminate()
      }
    }
  })
}
