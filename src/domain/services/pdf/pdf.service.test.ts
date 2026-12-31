import { describe, expect, it, vi } from 'vitest'

vi.mock('pdfjs-dist', () => ({
  getDocument: vi.fn(),
}))

import { getDocument } from 'pdfjs-dist'
import { extractPDFText } from './pdf.service'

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
