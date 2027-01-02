import { afterEach, describe, expect, it, vi } from 'vitest'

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
import { processPDF } from './document.service'

vi.mock('../pdf/pdf.service', () => ({
  extractPDFPageText: vi.fn(),
  hasImageContent: vi.fn(),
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

  it('uses OCR when a page contains both selectable text and images', async () => {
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

    vi.mocked(extractPDFPageText).mockResolvedValue(
      'Quotation reference: QT-001',
    )
    vi.mocked(hasImageContent).mockResolvedValue(true)
    vi.mocked(createOCRWorker).mockResolvedValue(mockWorker as never)
    vi.mocked(renderPDFPage).mockResolvedValue(mockCanvas)
    vi.mocked(recognizeText).mockResolvedValue(
      'Product description from scanned image',
    )

    const file = new File(['mock PDF content'], 'mixed.pdf', {
      type: 'application/pdf',
    })

    const result = await processPDF(file)

    expect(result.pages[0]).toEqual({
      pageNumber: 1,
      extractedText: 'Quotation reference: QT-001',
      ocrText: 'Product description from scanned image',
      combinedText: 'Quotation reference: QT-001',
    })

    expect(hasImageContent).toHaveBeenCalledWith(mockPage)
    expect(createOCRWorker).toHaveBeenCalledOnce()
    expect(renderPDFPage).toHaveBeenCalledWith(mockPage)
    expect(recognizeText).toHaveBeenCalledWith(mockWorker, mockCanvas)
    expect(mockCanvas.width).toBe(0)
    expect(mockCanvas.height).toBe(0)
    expect(mockWorker.terminate).toHaveBeenCalledOnce()
  })

  it('reuses one OCR worker across multiple scanned pages', async () => {
    const mockPDF = {
      numPages: 3,
      getPage: vi.fn().mockResolvedValue({}),
    }

    const mockWorker = {
      terminate: vi.fn().mockResolvedValue(undefined),
    }

    vi.mocked(withPDFDocument).mockImplementation(
      async (_file, callback) => callback(mockPDF as never),
    )

    vi.mocked(extractPDFPageText).mockResolvedValue('')
    vi.mocked(createOCRWorker).mockResolvedValue(mockWorker as never)
    vi.mocked(renderPDFPage).mockImplementation(async () => ({
      width: 100,
      height: 100,
    }) as HTMLCanvasElement)

    vi.mocked(recognizeText)
      .mockResolvedValueOnce('Scanned page one')
      .mockResolvedValueOnce('Scanned page two')
      .mockResolvedValueOnce('Scanned page three')

    const file = new File(['mock PDF content'], 'quotation.pdf', {
      type: 'application/pdf',
    })

    const result = await processPDF(file)

    expect(result.pages.map((page) => page.ocrText)).toEqual([
      'Scanned page one',
      'Scanned page two',
      'Scanned page three',
    ])

    expect(createOCRWorker).toHaveBeenCalledOnce()
    expect(renderPDFPage).toHaveBeenCalledTimes(3)
    expect(recognizeText).toHaveBeenCalledTimes(3)
    expect(mockWorker.terminate).toHaveBeenCalledOnce()
  })

  it('processes a mixed PDF using OCR only for scanned pages', async () => {
    const mockPDF = {
      numPages: 3,
      getPage: vi.fn().mockResolvedValue({}),
    }

    const mockWorker = {
      terminate: vi.fn().mockResolvedValue(undefined),
    }

    vi.mocked(withPDFDocument).mockImplementation(
      async (_file, callback) => callback(mockPDF as never),
    )

    vi.mocked(extractPDFPageText)
      .mockResolvedValueOnce('Digital RFQ content')
      .mockResolvedValueOnce('')
      .mockResolvedValueOnce('Digital quotation content')

    vi.mocked(createOCRWorker).mockResolvedValue(mockWorker as never)

    vi.mocked(renderPDFPage).mockResolvedValue({
      width: 100,
      height: 100,
    } as HTMLCanvasElement)

    vi.mocked(recognizeText).mockResolvedValue('Scanned page content')

    const file = new File(['mock PDF content'], 'mixed.pdf', {
      type: 'application/pdf',
    })

    const result = await processPDF(file)

    expect(result.pages).toEqual([
      {
        pageNumber: 1,
        extractedText: 'Digital RFQ content',
        ocrText: null,
        combinedText: 'Digital RFQ content',
      },
      {
        pageNumber: 2,
        extractedText: '',
        ocrText: 'Scanned page content',
        combinedText: 'Scanned page content',
      },
      {
        pageNumber: 3,
        extractedText: 'Digital quotation content',
        ocrText: null,
        combinedText: 'Digital quotation content',
      },
    ])

    expect(createOCRWorker).toHaveBeenCalledOnce()
    expect(renderPDFPage).toHaveBeenCalledOnce()
    expect(recognizeText).toHaveBeenCalledOnce()
    expect(mockWorker.terminate).toHaveBeenCalledOnce()
  })

  it('cleans up resources when OCR recognition fails', async () => {
    const mockPDF = {
      numPages: 1,
      getPage: vi.fn().mockResolvedValue({}),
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
    vi.mocked(recognizeText).mockRejectedValue(
      new Error('OCR recognition failed'),
    )

    const file = new File(['mock PDF content'], 'scanned.pdf', {
      type: 'application/pdf',
    })

    await expect(processPDF(file)).rejects.toThrow('OCR recognition failed')

    expect(mockCanvas.width).toBe(0)
    expect(mockCanvas.height).toBe(0)
    expect(mockWorker.terminate).toHaveBeenCalledOnce()
  })

  it('terminates the OCR worker when PDF page processing fails', async () => {
    const mockPDF = {
      numPages: 2,
      getPage: vi.fn()
        .mockResolvedValueOnce({})
        .mockRejectedValueOnce(new Error('Failed to load PDF page')),
    }

    const mockWorker = {
      terminate: vi.fn().mockResolvedValue(undefined),
    }

    vi.mocked(withPDFDocument).mockImplementation(
      async (_file, callback) => callback(mockPDF as never),
    )

    vi.mocked(extractPDFPageText).mockResolvedValue('')
    vi.mocked(createOCRWorker).mockResolvedValue(mockWorker as never)
    vi.mocked(renderPDFPage).mockResolvedValue({
      width: 100,
      height: 100,
    } as HTMLCanvasElement)
    vi.mocked(recognizeText).mockResolvedValue('Scanned page one')

    const file = new File(['mock PDF content'], 'scanned.pdf', {
      type: 'application/pdf',
    })

    await expect(processPDF(file)).rejects.toThrow('Failed to load PDF page')

    expect(createOCRWorker).toHaveBeenCalledOnce()
    expect(mockWorker.terminate).toHaveBeenCalledOnce()
  })

  it('propagates errors when OCR worker initialization fails', async () => {
    const mockPDF = {
      numPages: 1,
      getPage: vi.fn().mockResolvedValue({}),
    }

    vi.mocked(withPDFDocument).mockImplementation(
      async (_file, callback) => callback(mockPDF as never),
    )

    vi.mocked(extractPDFPageText).mockResolvedValue('')
    vi.mocked(createOCRWorker).mockRejectedValue(
      new Error('Failed to initialize OCR worker'),
    )

    const file = new File(['mock PDF content'], 'scanned.pdf', {
      type: 'application/pdf',
    })

    await expect(processPDF(file)).rejects.toThrow(
      'Failed to initialize OCR worker',
    )

    expect(createOCRWorker).toHaveBeenCalledOnce()
  })
})
