import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDocument, OPS } from 'pdfjs-dist'
import { extractPDFText, renderPDFPage, withPDFDocument, hasImageContent } from './pdf.service'
import type { PDFPageProxy } from 'pdfjs-dist'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

vi.mock('pdfjs-dist', async (importOriginal) => {
  const actual = await importOriginal<typeof import('pdfjs-dist')>()

  return {
    ...actual,
    getDocument: vi.fn(),
  }
})

describe('withPDFDocument', () => {
  it('loads a PDF and passes the document to the callback', async () => {
    const mockPDF = {
      numPages: 1,
    }

    const mockDestroy = vi.fn().mockResolvedValue(undefined)

    vi.mocked(getDocument).mockReturnValue({
      promise: Promise.resolve(mockPDF),
      destroy: mockDestroy,
    } as never)

    const file = new File(['mock PDF content'], 'rfq.pdf', {
      type: 'application/pdf',
    })

    const callback = vi.fn().mockResolvedValue('processed')

    const result = await withPDFDocument(file, callback)

    expect(callback).toHaveBeenCalledWith(mockPDF)
    expect(result).toBe('processed')
    expect(mockDestroy).toHaveBeenCalledOnce()
  })

  it('destroys the PDF loading task when the callback fails', async () => {
    const mockDestroy = vi.fn().mockResolvedValue(undefined)

    vi.mocked(getDocument).mockReturnValue({
      promise: Promise.resolve({
        numPages: 1,
      }),
      destroy: mockDestroy,
    } as never)

    const file = new File(['mock PDF content'], 'rfq.pdf', {
      type: 'application/pdf',
    })

    const error = new Error('PDF processing failed')
    const callback = vi.fn().mockRejectedValue(error)

    await expect(withPDFDocument(file, callback)).rejects.toThrow(
      'PDF processing failed',
    )

    expect(mockDestroy).toHaveBeenCalledOnce()
  })

  it('propagates errors when PDF loading fails and still destroys the loading task', async () => {
    const error = new Error('Invalid PDF document')
    const mockDestroy = vi.fn().mockResolvedValue(undefined)

    vi.mocked(getDocument).mockReturnValue({
      promise: Promise.reject(error),
      destroy: mockDestroy,
    } as never)

    const file = new File(['invalid PDF content'], 'invalid.pdf', {
      type: 'application/pdf',
    })

    const callback = vi.fn()

    await expect(withPDFDocument(file, callback)).rejects.toThrow(
      'Invalid PDF document',
    )

    expect(callback).not.toHaveBeenCalled()
    expect(mockDestroy).toHaveBeenCalledOnce()
  })
})

describe('extractPDFText', () => {
  it('extracts text from a single-page PDF', async () => {
    const mockGetTextContent = vi.fn().mockResolvedValue({
      items: [
        { str: 'Request for Quotation' },
        { str: 'Office Supplies' },
      ],
    })

    const mockGetPage = vi.fn().mockResolvedValue({
      getTextContent: mockGetTextContent,
    })

    vi.mocked(getDocument).mockReturnValue({
      promise: Promise.resolve({
        numPages: 1,
        getPage: mockGetPage,
      }),
      destroy: vi.fn().mockResolvedValue(undefined),
    } as never)

    const file = new File(['mock PDF content'], 'rfq.pdf', {
      type: 'application/pdf',
    })

    const result = await extractPDFText(file)

    expect(result).toEqual({
      totalPages: 1,
      pages: [
        {
          pageNumber: 1,
          text: 'Request for Quotation Office Supplies',
        },
      ],
    })

    expect(mockGetPage).toHaveBeenCalledWith(1)
    expect(mockGetTextContent).toHaveBeenCalledOnce()
  })

  it('extracts text from multiple PDF pages', async () => {
    const mockGetPage = vi.fn()
      .mockResolvedValueOnce({
        getTextContent: vi.fn().mockResolvedValue({
          items: [{ str: 'Request for Quotation' }],
        }),
      })
      .mockResolvedValueOnce({
        getTextContent: vi.fn().mockResolvedValue({
          items: [{ str: 'Supplier Requirements' }],
        }),
      })

    vi.mocked(getDocument).mockReturnValue({
      promise: Promise.resolve({
        numPages: 2,
        getPage: mockGetPage,
      }),
      destroy: vi.fn().mockResolvedValue(undefined),
    } as never)

    const file = new File(['mock PDF content'], 'rfq.pdf', {
      type: 'application/pdf',
    })

    const result = await extractPDFText(file)

    expect(result).toEqual({
      totalPages: 2,
      pages: [
        {
          pageNumber: 1,
          text: 'Request for Quotation',
        },
        {
          pageNumber: 2,
          text: 'Supplier Requirements',
        },
      ],
    })

    expect(mockGetPage).toHaveBeenCalledTimes(2)
    expect(mockGetPage).toHaveBeenNthCalledWith(1, 1)
    expect(mockGetPage).toHaveBeenNthCalledWith(2, 2)
  })

  it('returns an empty string for a page without selectable text', async () => {
    const mockGetTextContent = vi.fn().mockResolvedValue({
      items: [],
    })

    const mockGetPage = vi.fn().mockResolvedValue({
      getTextContent: mockGetTextContent,
    })

    vi.mocked(getDocument).mockReturnValue({
      promise: Promise.resolve({
        numPages: 1,
        getPage: mockGetPage,
      }),
      destroy: vi.fn().mockResolvedValue(undefined),
    } as never)

    const file = new File(['mock PDF content'], 'scanned.pdf', {
      type: 'application/pdf',
    })

    const result = await extractPDFText(file)

    expect(result).toEqual({
      totalPages: 1,
      pages: [
        {
          pageNumber: 1,
          text: '',
        },
      ],
    })
  })

  it('propagates errors when PDF loading fails', async () => {
    const error = new Error('Invalid PDF document')

    vi.mocked(getDocument).mockReturnValue({
      promise: Promise.reject(error),
      destroy: vi.fn().mockResolvedValue(undefined),
    } as never)

    const file = new File(['invalid PDF content'], 'invalid.pdf', {
      type: 'application/pdf',
    })

    await expect(extractPDFText(file)).rejects.toThrow(
      'Invalid PDF document',
    )
  })

  it('destroys the PDF loading task when page extraction fails', async () => {
    const error = new Error('Failed to extract PDF page')
    const mockDestroy = vi.fn().mockResolvedValue(undefined)

    vi.mocked(getDocument).mockReturnValue({
      promise: Promise.resolve({
        numPages: 1,
        getPage: vi.fn().mockRejectedValue(error),
      }),
      destroy: mockDestroy,
    } as never)

    const file = new File(['mock PDF content'], 'rfq.pdf', {
      type: 'application/pdf',
    })

    await expect(extractPDFText(file)).rejects.toThrow(
      'Failed to extract PDF page',
    )

    expect(mockDestroy).toHaveBeenCalledOnce()
  })
})

describe('renderPDFPage', () => {
  it('renders a PDF page to a canvas', async () => {
    const mockRenderTask = {
      promise: Promise.resolve(),
    }

    const mockRender = vi.fn().mockReturnValue(mockRenderTask)

    const mockContext = {} as CanvasRenderingContext2D

    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn().mockReturnValue(mockContext),
    } as unknown as HTMLCanvasElement

    const mockCreateElement = vi.fn().mockReturnValue(mockCanvas)

    vi.stubGlobal('document', {
      createElement: mockCreateElement,
    })

    const mockViewport = {
      width: 1224,
      height: 1584,
    }

    const mockPage = {
      getViewport: vi.fn().mockReturnValue(mockViewport),
      render: mockRender,
    } as unknown as PDFPageProxy

    const result = await renderPDFPage(mockPage)

    expect(mockCreateElement).toHaveBeenCalledWith('canvas')
    expect(mockPage.getViewport).toHaveBeenCalledWith({ scale: 2 })
    expect(mockCanvas.width).toBe(1224)
    expect(mockCanvas.height).toBe(1584)
    expect(mockRender).toHaveBeenCalledWith({
      canvas: mockCanvas,
      canvasContext: mockContext,
      viewport: mockViewport,
    })
    expect(result).toBe(mockCanvas)
  })

  it('renders a PDF page using a custom scale', async () => {
    const mockRenderTask = {
      promise: Promise.resolve(),
    }

    const mockContext = {} as CanvasRenderingContext2D

    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn().mockReturnValue(mockContext),
    } as unknown as HTMLCanvasElement

    vi.stubGlobal('document', {
      createElement: vi.fn().mockReturnValue(mockCanvas),
    })

    const mockViewport = {
      width: 918,
      height: 1188,
    }

    const mockPage = {
      getViewport: vi.fn().mockReturnValue(mockViewport),
      render: vi.fn().mockReturnValue(mockRenderTask),
    } as unknown as PDFPageProxy

    await renderPDFPage(mockPage, 1.5)

    expect(mockPage.getViewport).toHaveBeenCalledWith({ scale: 1.5 })
    expect(mockCanvas.width).toBe(918)
    expect(mockCanvas.height).toBe(1188)
  })

  it('throws an error when the canvas rendering context is unavailable', async () => {
    const mockCanvas = {
      getContext: vi.fn().mockReturnValue(null),
    } as unknown as HTMLCanvasElement

    vi.stubGlobal('document', {
      createElement: vi.fn().mockReturnValue(mockCanvas),
    })

    const mockPage = {
      getViewport: vi.fn().mockReturnValue({
        width: 1224,
        height: 1584,
      }),
      render: vi.fn(),
    } as unknown as PDFPageProxy

    await expect(renderPDFPage(mockPage)).rejects.toThrow(
      'Failed to create canvas rendering context.',
    )

    expect(mockPage.render).not.toHaveBeenCalled()
  })
})

describe('hasImageContent', () => {
  it.each([
    OPS.paintImageXObject,
    OPS.paintInlineImageXObject,
    OPS.paintImageMaskXObject,
    OPS.paintImageXObjectRepeat,
  ])('returns true when image operation %s is present', async (operation) => {
    const page = {
      getOperatorList: vi.fn().mockResolvedValue({
        fnArray: [operation],
      }),
    } as unknown as PDFPageProxy

    await expect(hasImageContent(page)).resolves.toBe(true)
    expect(page.getOperatorList).toHaveBeenCalledOnce()
  })

  it('returns false when no image operations are present', async () => {
    const page = {
      getOperatorList: vi.fn().mockResolvedValue({
        fnArray: [],
      }),
    } as unknown as PDFPageProxy

    await expect(hasImageContent(page)).resolves.toBe(false)
  })

  it('propagates errors from getOperatorList', async () => {
    const error = new Error('Failed to retrieve PDF operator list.')

    const page = {
      getOperatorList: vi.fn().mockRejectedValue(error),
    } as unknown as PDFPageProxy

    await expect(hasImageContent(page)).rejects.toThrow(error)
  })
})
