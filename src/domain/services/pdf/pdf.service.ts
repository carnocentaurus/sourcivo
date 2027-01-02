// src/domain/services/pdf/pdf.service.ts

import { getDocument, OPS } from 'pdfjs-dist'
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'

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

// Execute an operation while keeping the PDF document loaded.
export async function withPDFDocument<T>(
  file: File,
  callback: (pdf: PDFDocumentProxy) => Promise<T>,
): Promise<T> {
  const data = await file.arrayBuffer()
  const loadingTask = getDocument({ data })

  try {
    const pdf = await loadingTask.promise

    return await callback(pdf)
  } finally {
    await loadingTask.destroy()
  }
}

// Extract selectable text from a single PDF page.
export async function extractPDFPageText(
  page: PDFPageProxy,
): Promise<string> {
  const textContent = await page.getTextContent()

  return textContent.items
    .map((item) => {
      if ('str' in item) {
        return item.str
      }

      return ''
    })
    .join(' ')
    .trim()
}

// Check whether a PDF page contains image-rendering operations.
export async function hasImageContent(
  page: PDFPageProxy,
): Promise<boolean> {
  const operatorList = await page.getOperatorList()

  const imageOperations = [
    OPS.paintImageXObject,
    OPS.paintInlineImageXObject,
    OPS.paintImageMaskXObject,
    OPS.paintImageXObjectRepeat,
  ]

  return operatorList.fnArray.some((operation) =>
    imageOperations.includes(operation),
  )
}

// Extract text from an uploaded PDF file.
export async function extractPDFText(
  file: File,
): Promise<PDFTextExtractionResult> {
  return withPDFDocument(file, async (pdf) => {
    const pages: PDFPageText[] = []

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber)
      const text = await extractPDFPageText(page)

      pages.push({
        pageNumber,
        text,
      })
    }

    return {
      totalPages: pdf.numPages,
      pages,
    }
  })
}

// Render a PDF page to a canvas for OCR processing.
export async function renderPDFPage(
  page: PDFPageProxy,
  scale = 2,
): Promise<HTMLCanvasElement> {
  const viewport = page.getViewport({ scale })

  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('Failed to create canvas rendering context.')
  }

  canvas.width = Math.floor(viewport.width)
  canvas.height = Math.floor(viewport.height)

  const renderTask = page.render({
    canvas,
    canvasContext: context,
    viewport,
  })

  await renderTask.promise

  return canvas
}
