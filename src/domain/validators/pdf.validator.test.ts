import { describe, expect, it } from 'vitest'
import {
  MAX_PDF_SIZE,
  validatePDFFile,
} from './pdf.validator'

describe('validatePDFFile', () => {
  function createPDFFile(
    name = 'document.pdf',
    type = 'application/pdf',
    content = '%PDF-1.7',
  ): File {
    return new File([content], name, { type })
  }

  it('accepts a valid PDF file', async () => {
    const file = createPDFFile()
    const result = await validatePDFFile(file)

    expect(result).toEqual({
      valid: true,
      error: null,
    })
  })

  it('accepts a PDF file at the maximum size limit', async () => {
    const content = new Uint8Array(MAX_PDF_SIZE)
    content.set(new TextEncoder().encode('%PDF-1.7'))

    const file = new File([content], 'document.pdf', {
      type: 'application/pdf',
    })

    const result = await validatePDFFile(file)

    expect(result.valid).toBe(true)
  })

  it('rejects an incorrect file extension', async () => {
    const file = createPDFFile('document.png')
    const result = await validatePDFFile(file)

    expect(result).toEqual({
      valid: false,
      error: 'File must have a .pdf extension',
    })
  })

  it('accepts an uppercase PDF extension', async () => {
    const file = createPDFFile('DOCUMENT.PDF')
    const result = await validatePDFFile(file)

    expect(result.valid).toBe(true)
  })

  it('rejects an incorrect MIME type', async () => {
    const file = createPDFFile(
      'document.pdf',
      'image/png',
    )
    const result = await validatePDFFile(file)

    expect(result).toEqual({
      valid: false,
      error: 'File must have an application/pdf MIME type',
    })
  })

  it('rejects an empty file', async () => {
    const file = createPDFFile(
      'document.pdf',
      'application/pdf',
      '',
    )
    const result = await validatePDFFile(file)

    expect(result).toEqual({
      valid: false,
      error: 'PDF file cannot be empty',
    })
  })

  it('rejects a file exceeding the maximum size limit', async () => {
    const content = new Uint8Array(MAX_PDF_SIZE + 1)

    const file = new File([content], 'document.pdf', {
      type: 'application/pdf',
    })

    const result = await validatePDFFile(file)

    expect(result).toEqual({
      valid: false,
      error: 'PDF file exceeds the 20 MiB size limit',
    })
  })

  it('rejects a file without a valid PDF signature', async () => {
    const file = createPDFFile(
      'document.pdf',
      'application/pdf',
      'NOT-A-PDF',
    )
    const result = await validatePDFFile(file)

    expect(result).toEqual({
      valid: false,
      error: 'File does not contain a valid PDF signature',
    })
  })
})
