// src/domain/services/document/document.service.ts

import { withPDFDocument } from '../pdf/pdf.service'
//import { extractPDFText } from '../pdf/pdf.service'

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
    const pages: ProcessedPDFPage[] = []

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber)
      const textContent = await page.getTextContent()

      const extractedText = textContent.items
        .map((item) => {
          if ('str' in item) {
            return item.str
          }

          return ''
        })
        .join(' ')
        .trim()

      pages.push({
        pageNumber,
        extractedText,
        ocrText: null,
        combinedText: extractedText,
      })
    }

    return {
      totalPages: pdf.numPages,
      pages,
    }
  })
}
