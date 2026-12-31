// src/domain/services/pdf/pdf.service.ts

import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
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

// Extract text from an uploaded PDF file.
export async function extractPDFText(
  file: File,
): Promise<PDFTextExtractionResult> {
  const data = await file.arrayBuffer()

  const pdf = await getDocument({ data }).promise

  const pages: PDFPageText[] = []

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber)
    const textContent = await page.getTextContent()

    const text = textContent.items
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
      text,
    })
  }

  return {
    totalPages: pdf.numPages,
    pages,
  }
}
