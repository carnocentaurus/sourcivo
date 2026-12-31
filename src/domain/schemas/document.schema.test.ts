import { describe, expect, it } from 'vitest'
import { documentSchema } from './document.schema'

describe('documentSchema', () => {
  const validDocument = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    filename: 'rfq-document.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1024,
    role: 'rfq',
  }

  it('accepts valid RFQ document metadata', () => {
    expect(documentSchema.safeParse(validDocument).success).toBe(true)
  })

  it('accepts valid supplier quotation metadata', () => {
    const document = {
      ...validDocument,
      filename: 'supplier-quotation.pdf',
      role: 'supplier_quotation',
    }

    expect(documentSchema.safeParse(document).success).toBe(true)
  })

  it('rejects an invalid UUID', () => {
    const document = { ...validDocument, id: 'invalid-uuid' }

    expect(documentSchema.safeParse(document).success).toBe(false)
  })

  it('rejects an empty filename', () => {
    const document = { ...validDocument, filename: '   ' }

    expect(documentSchema.safeParse(document).success).toBe(false)
  })

  it('rejects an incorrect MIME type', () => {
    const document = { ...validDocument, mimeType: 'image/png' }

    expect(documentSchema.safeParse(document).success).toBe(false)
  })

  it('rejects a zero file size', () => {
    const document = { ...validDocument, sizeBytes: 0 }

    expect(documentSchema.safeParse(document).success).toBe(false)
  })

  it('rejects a negative file size', () => {
    const document = { ...validDocument, sizeBytes: -1024 }

    expect(documentSchema.safeParse(document).success).toBe(false)
  })

  it('rejects a decimal file size', () => {
    const document = { ...validDocument, sizeBytes: 1024.5 }

    expect(documentSchema.safeParse(document).success).toBe(false)
  })

  it('rejects an invalid document role', () => {
    const document = { ...validDocument, role: 'invoice' }

    expect(documentSchema.safeParse(document).success).toBe(false)
  })
})
