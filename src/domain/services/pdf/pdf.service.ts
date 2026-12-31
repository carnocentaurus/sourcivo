// src/domain/services/pdf/pdf.service.ts

import { GlobalWorkerOptions } from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

// Configure the PDF.js worker.
GlobalWorkerOptions.workerSrc = pdfWorker

// Extracted text from a single PDF page.
export interface PDFPageText {
  pageNumber: number
  text: string
}

// Complete PDF text extraction result.
export interface PDFTextExtractionResult {
  totalPages: number
  pages: PDFPageText[]
}
