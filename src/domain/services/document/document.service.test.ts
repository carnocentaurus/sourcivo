import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  extractPDFPageText,
  renderPDFPage,
  withPDFDocument,
} from '../pdf/pdf.service'
import {
  createOCRWorker,
  recognizeText,
} from '../ocr/ocr.service'
import { processPDF } from './document.service'

vi.mock('../pdf/pdf.service', () => ({
  extractPDFPageText: vi.fn(),
  renderPDFPage: vi.fn(),
  withPDFDocument: vi.fn(),
}))

vi.mock('../ocr/ocr.service', () => ({
  createOCRWorker: vi.fn(),
  recognizeText: vi.fn(),
}))

afterEach(() => {
  vi.resetAllMocks()
})

describe('processPDF', () => {
  it('processes a digital PDF without initializing OCR', async () => {
    const mockPDF = {
      numPages: 2,
      getPage: vi.fn(),
    }

    vi.mocked(withPDFDocument).mockImplementation(
      async (_file, callback) => callback(mockPDF as never),
    )

    vi.mocked(extractPDFPageText)
      .mockResolvedValueOnce('RFQ document')
      .mockResolvedValueOnce('Requested items')

    const file = new File(['mock PDF content'], 'rfq.pdf', {
      type: 'application/pdf',
    })

    const result = await processPDF(file)

    expect(result).toEqual({
      totalPages: 2,
      pages: [
        {
          pageNumber: 1,
          extractedText: 'RFQ document',
          ocrText: null,
          combinedText: 'RFQ document',
        },
        {
          pageNumber: 2,
          extractedText: 'Requested items',
          ocrText: null,
          combinedText: 'Requested items',
        },
      ],
    })

    expect(mockPDF.getPage).toHaveBeenCalledTimes(2)
    expect(createOCRWorker).not.toHaveBeenCalled()
    expect(renderPDFPage).not.toHaveBeenCalled()
    expect(recognizeText).not.toHaveBeenCalled()
  })

  it('processes a scanned PDF using OCR', async () => {
    const mockPage = {}
    const mockPDF = {
      numPages: 1,
      getPage: vi.fn().mockResolvedValue(mockPage),
    }

    const mockWorker = {
      terminate: vi.fn().mockResolvedValue(undefined),
    }

    const mockCanvas = {
      width: 100,
      height: 100,
    } as HTMLCanvasElement

    vi.mocked(withPDFDocument).mockImplementation(
      async (_file, callback) => callback(mockPDF as never),
    )

    vi.mocked(extractPDFPageText).mockResolvedValue('')
    vi.mocked(createOCRWorker).mockResolvedValue(mockWorker as never)
    vi.mocked(renderPDFPage).mockResolvedValue(mockCanvas)
    vi.mocked(recognizeText).mockResolvedValue('Scanned quotation text')

    const file = new File(['mock PDF content'], 'quotation.pdf', {
      type: 'application/pdf',
    })

    const result = await processPDF(file)

    expect(result).toEqual({
      totalPages: 1,
      pages: [
        {
          pageNumber: 1,
          extractedText: '',
          ocrText: 'Scanned quotation text',
          combinedText: 'Scanned quotation text',
        },
      ],
    })

    expect(createOCRWorker).toHaveBeenCalledOnce()
    expect(renderPDFPage).toHaveBeenCalledWith(mockPage)
    expect(recognizeText).toHaveBeenCalledWith(mockWorker, mockCanvas)
    expect(mockCanvas.width).toBe(0)
    expect(mockCanvas.height).toBe(0)
    expect(mockWorker.terminate).toHaveBeenCalledOnce()
  })
})
