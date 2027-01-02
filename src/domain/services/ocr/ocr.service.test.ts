import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Worker } from 'tesseract.js'

const { mockCreateWorker, mockRecognize } = vi.hoisted(() => ({
  mockCreateWorker: vi.fn(),
  mockRecognize: vi.fn(),
}))

vi.mock('tesseract.js', () => ({
  createWorker: mockCreateWorker,
}))

import { createOCRWorker, recognizeText } from './ocr.service'

describe('OCR service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('createOCRWorker', () => {
    it('initializes and returns an OCR worker', async () => {
      const mockWorker = {
        recognize: mockRecognize,
      } as unknown as Worker

      mockCreateWorker.mockResolvedValue(mockWorker)

      const worker = await createOCRWorker()

      expect(mockCreateWorker).toHaveBeenCalledWith('eng')
      expect(worker).toBe(mockWorker)
    })

    it('propagates errors when worker initialization fails', async () => {
      const error = new Error('Failed to initialize OCR worker')

      mockCreateWorker.mockRejectedValue(error)

      await expect(createOCRWorker()).rejects.toThrow(
        'Failed to initialize OCR worker',
      )
    })
  })

  describe('recognizeText', () => {
    it('returns recognized text with whitespace trimmed', async () => {
      const mockWorker = {
        recognize: mockRecognize,
      } as unknown as Worker

      mockRecognize.mockResolvedValue({
        data: {
          text: '  Sample quotation text  \n',
        },
      })

      const mockCanvas = {} as HTMLCanvasElement

      const result = await recognizeText(mockWorker, mockCanvas)

      expect(mockRecognize).toHaveBeenCalledWith(mockCanvas)
      expect(result).toBe('Sample quotation text')
    })

    it('propagates errors when text recognition fails', async () => {
      const error = new Error('OCR recognition failed')

      const mockWorker = {
        recognize: mockRecognize,
      } as unknown as Worker

      mockRecognize.mockRejectedValue(error)

      await expect(
        recognizeText(mockWorker, {} as HTMLCanvasElement),
      ).rejects.toThrow('OCR recognition failed')
    })
  })
})
