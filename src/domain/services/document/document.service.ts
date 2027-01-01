// src/domain/services/document/document.service.ts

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
