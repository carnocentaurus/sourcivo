import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDocument } from 'pdfjs-dist'
import { extractPDFText, renderPDFPage } from './pdf.service'
import type { PDFPageProxy } from 'pdfjs-dist'

afterEach(() => {
  vi.unstubAllGlobals()
})

vi.mock('pdfjs-dist', () => ({
  getDocument: vi.fn(),
}))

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
