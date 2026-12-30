import { describe, expect, it } from 'vitest'
import {
  rfqItemSchema,
  rfqSchema,
} from './rfq.schema'

describe('rfqItemSchema', () => {
  it('accepts a valid RFQ item', () => {
    const result = rfqItemSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      originalDescription: 'A4 Bond Paper',
      normalizedDescription: 'A4 bond paper',
      quantity: {
        value: '10',
        unit: 'reams',
      },
      originalSpecifications: '80 GSM, 500 sheets per ream',
      normalizedSpecifications: '80 GSM',
      sourceReferences: [
        {
          documentId: '550e8400-e29b-41d4-a716-446655440001',
          pageNumber: 1,
          excerpt: 'A4 Bond Paper - 10 reams',
        },
      ],
    })

    expect(result.success).toBe(true)
  })

  it('accepts nullable fields', () => {
    const result = rfqItemSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      originalDescription: 'A4 Bond Paper',
      normalizedDescription: null,
      quantity: null,
      originalSpecifications: null,
      normalizedSpecifications: null,
      sourceReferences: [],
    })

    expect(result.success).toBe(true)
  })

  it('trims whitespace around the original description', () => {
    const result = rfqItemSchema.parse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      originalDescription: ' A4 Bond Paper ',
      normalizedDescription: null,
      quantity: null,
      originalSpecifications: null,
      normalizedSpecifications: null,
      sourceReferences: [],
    })

    expect(result.originalDescription).toBe('A4 Bond Paper')
  })

  it.each([
    '',
    '   ',
  ])('rejects empty original description: %s', (description) => {
    expect(rfqItemSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      originalDescription: description,
      normalizedDescription: null,
      quantity: null,
      originalSpecifications: null,
      normalizedSpecifications: null,
      sourceReferences: [],
    }).success).toBe(false)
  })

  it('rejects an invalid UUID', () => {
    expect(rfqItemSchema.safeParse({
      id: 'invalid-uuid',
      originalDescription: 'A4 Bond Paper',
      normalizedDescription: null,
      quantity: null,
      originalSpecifications: null,
      normalizedSpecifications: null,
      sourceReferences: [],
    }).success).toBe(false)
  })

  it('rejects an invalid quantity', () => {
    expect(rfqItemSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      originalDescription: 'A4 Bond Paper',
      normalizedDescription: null,
      quantity: {
        value: 'invalid',
        unit: 'reams',
      },
      originalSpecifications: null,
      normalizedSpecifications: null,
      sourceReferences: [],
    }).success).toBe(false)
  })

  it('rejects an invalid source reference', () => {
    expect(rfqItemSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      originalDescription: 'A4 Bond Paper',
      normalizedDescription: null,
      quantity: null,
      originalSpecifications: null,
      normalizedSpecifications: null,
      sourceReferences: [
        {
          documentId: 'invalid-uuid',
          pageNumber: 1,
        },
      ],
    }).success).toBe(false)
  })
})

describe('rfqSchema', () => {
  it('accepts a valid RFQ', () => {
    const result = rfqSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      buyerName: 'ABC Corporation',
      referenceNumber: 'RFQ-2026-001',
      issueDate: '2026-01-10',
      closingDate: '2026-01-20',
      deliveryRequirements: 'Deliver to the main office',
      purchasingConditions: 'Subject to buyer approval',
      items: [
        {
          id: '550e8400-e29b-41d4-a716-446655440001',
          originalDescription: 'A4 Bond Paper',
          normalizedDescription: 'A4 bond paper',
          quantity: {
            value: '10',
            unit: 'reams',
          },
          originalSpecifications: '80 GSM',
          normalizedSpecifications: '80 GSM',
          sourceReferences: [],
        },
      ],
      sourceReferences: [],
    })

    expect(result.success).toBe(true)
  })

  it('accepts nullable fields and empty arrays', () => {
    const result = rfqSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      buyerName: null,
      referenceNumber: null,
      issueDate: null,
      closingDate: null,
      deliveryRequirements: null,
      purchasingConditions: null,
      items: [],
      sourceReferences: [],
    })

    expect(result.success).toBe(true)
  })

  it('accepts a closing date equal to the issue date', () => {
    const result = rfqSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      buyerName: null,
      referenceNumber: null,
      issueDate: '2026-01-10',
      closingDate: '2026-01-10',
      deliveryRequirements: null,
      purchasingConditions: null,
      items: [],
      sourceReferences: [],
    })

    expect(result.success).toBe(true)
  })

  it('rejects a closing date earlier than the issue date', () => {
    const result = rfqSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      buyerName: null,
      referenceNumber: null,
      issueDate: '2026-01-20',
      closingDate: '2026-01-10',
      deliveryRequirements: null,
      purchasingConditions: null,
      items: [],
      sourceReferences: [],
    })

    expect(result.success).toBe(false)

    if (!result.success) {
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ['closingDate'],
          message: 'Closing date cannot be earlier than issue date',
        }),
      )
    }
  })

  it.each([
    '2026-13-01',
    'invalid-date',
    '2026-02-30',
  ])('rejects invalid issue date: %s', (issueDate) => {
    expect(rfqSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      buyerName: null,
      referenceNumber: null,
      issueDate,
      closingDate: null,
      deliveryRequirements: null,
      purchasingConditions: null,
      items: [],
      sourceReferences: [],
    }).success).toBe(false)
  })

  it('rejects an invalid RFQ item', () => {
    expect(rfqSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      buyerName: null,
      referenceNumber: null,
      issueDate: null,
      closingDate: null,
      deliveryRequirements: null,
      purchasingConditions: null,
      items: [
        {
          id: 'invalid-uuid',
          originalDescription: 'A4 Bond Paper',
          normalizedDescription: null,
          quantity: null,
          originalSpecifications: null,
          normalizedSpecifications: null,
          sourceReferences: [],
        },
      ],
      sourceReferences: [],
    }).success).toBe(false)
  })

  it('rejects an invalid source reference', () => {
    expect(rfqSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      buyerName: null,
      referenceNumber: null,
      issueDate: null,
      closingDate: null,
      deliveryRequirements: null,
      purchasingConditions: null,
      items: [],
      sourceReferences: [
        {
          documentId: 'invalid-uuid',
          pageNumber: 1,
        },
      ],
    }).success).toBe(false)
  })
})
