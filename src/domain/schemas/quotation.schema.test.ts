import { describe, expect, it } from 'vitest'
import {
  quotationItemSchema,
  supplierQuotationSchema,
} from './quotation.schema'

describe('quotationItemSchema', () => {
  it('accepts a valid quotation item', () => {
    const result = quotationItemSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      originalDescription: 'A4 Bond Paper',
      normalizedDescription: 'A4 bond paper',
      quantity: {
        value: '10',
        unit: 'reams',
      },
      originalSpecifications: '80 GSM, 500 sheets per ream',
      normalizedSpecifications: '80 GSM',
      unitPrice: {
        amount: '150.00',
        currency: 'PHP',
      },
      lineTotal: {
        amount: '1500.00',
        currency: 'PHP',
      },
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
    const result = quotationItemSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      originalDescription: 'A4 Bond Paper',
      normalizedDescription: null,
      quantity: null,
      originalSpecifications: null,
      normalizedSpecifications: null,
      unitPrice: null,
      lineTotal: null,
      sourceReferences: [],
    })

    expect(result.success).toBe(true)
  })

  it('trims whitespace around the original description', () => {
    const result = quotationItemSchema.parse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      originalDescription: ' A4 Bond Paper ',
      normalizedDescription: null,
      quantity: null,
      originalSpecifications: null,
      normalizedSpecifications: null,
      unitPrice: null,
      lineTotal: null,
      sourceReferences: [],
    })

    expect(result.originalDescription).toBe('A4 Bond Paper')
  })

  it.each([
    '',
    '   ',
  ])('rejects empty original description: %s', (description) => {
    expect(quotationItemSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      originalDescription: description,
      normalizedDescription: null,
      quantity: null,
      originalSpecifications: null,
      normalizedSpecifications: null,
      unitPrice: null,
      lineTotal: null,
      sourceReferences: [],
    }).success).toBe(false)
  })

  it('rejects an invalid UUID', () => {
    expect(quotationItemSchema.safeParse({
      id: 'invalid-uuid',
      originalDescription: 'A4 Bond Paper',
      normalizedDescription: null,
      quantity: null,
      originalSpecifications: null,
      normalizedSpecifications: null,
      unitPrice: null,
      lineTotal: null,
      sourceReferences: [],
    }).success).toBe(false)
  })

  it('rejects an invalid quantity', () => {
    expect(quotationItemSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      originalDescription: 'A4 Bond Paper',
      normalizedDescription: null,
      quantity: {
        value: 'invalid',
        unit: 'reams',
      },
      originalSpecifications: null,
      normalizedSpecifications: null,
      unitPrice: null,
      lineTotal: null,
      sourceReferences: [],
    }).success).toBe(false)
  })

  it('rejects an invalid monetary value', () => {
    expect(quotationItemSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      originalDescription: 'A4 Bond Paper',
      normalizedDescription: null,
      quantity: null,
      originalSpecifications: null,
      normalizedSpecifications: null,
      unitPrice: {
        amount: 'invalid',
        currency: 'PHP',
      },
      lineTotal: null,
      sourceReferences: [],
    }).success).toBe(false)
  })

  it('rejects an invalid source reference', () => {
    expect(quotationItemSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      originalDescription: 'A4 Bond Paper',
      normalizedDescription: null,
      quantity: null,
      originalSpecifications: null,
      normalizedSpecifications: null,
      unitPrice: null,
      lineTotal: null,
      sourceReferences: [
        {
          documentId: 'invalid-uuid',
          pageNumber: 1,
        },
      ],
    }).success).toBe(false)
  })
})

describe('supplierQuotationSchema', () => {
  it('accepts a valid supplier quotation', () => {
    const result = supplierQuotationSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      supplierName: 'ABC Supplies',
      quotationReference: 'QUO-2026-001',
      quotationDate: '2026-01-10',
      validUntil: '2026-01-20',
      currency: 'PHP',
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
          unitPrice: {
            amount: '150.00',
            currency: 'PHP',
          },
          lineTotal: {
            amount: '1500.00',
            currency: 'PHP',
          },
          sourceReferences: [],
        },
      ],
      subtotal: {
        amount: '1500.00',
        currency: 'PHP',
      },
      discounts: [],
      taxes: [],
      deliveryCharges: {
        amount: '100.00',
        currency: 'PHP',
      },
      grandTotal: {
        amount: '1600.00',
        currency: 'PHP',
      },
      paymentTerms: 'Payment within 30 days',
      deliveryTerms: 'Delivery within 7 days',
      sourceReferences: [],
    })

    expect(result.success).toBe(true)
  })

  it('accepts nullable fields and empty arrays', () => {
    const result = supplierQuotationSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      supplierName: null,
      quotationReference: null,
      quotationDate: null,
      validUntil: null,
      currency: null,
      items: [],
      subtotal: null,
      discounts: null,
      taxes: null,
      deliveryCharges: null,
      grandTotal: null,
      paymentTerms: null,
      deliveryTerms: null,
      sourceReferences: [],
    })

    expect(result.success).toBe(true)
  })

  it('accepts a validity date equal to the quotation date', () => {
    const result = supplierQuotationSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      supplierName: null,
      quotationReference: null,
      quotationDate: '2026-01-10',
      validUntil: '2026-01-10',
      currency: null,
      items: [],
      subtotal: null,
      discounts: null,
      taxes: null,
      deliveryCharges: null,
      grandTotal: null,
      paymentTerms: null,
      deliveryTerms: null,
      sourceReferences: [],
    })

    expect(result.success).toBe(true)
  })

  it('rejects a validity date earlier than the quotation date', () => {
    const result = supplierQuotationSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      supplierName: null,
      quotationReference: null,
      quotationDate: '2026-01-20',
      validUntil: '2026-01-10',
      currency: null,
      items: [],
      subtotal: null,
      discounts: null,
      taxes: null,
      deliveryCharges: null,
      grandTotal: null,
      paymentTerms: null,
      deliveryTerms: null,
      sourceReferences: [],
    })

    expect(result.success).toBe(false)

    if (!result.success) {
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ['validUntil'],
          message: 'Quotation validity date cannot be earlier than quotation date',
        }),
      )
    }
  })

    it('rejects an item unit price with a different currency', () => {
    const result = supplierQuotationSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      supplierName: null,
      quotationReference: null,
      quotationDate: null,
      validUntil: null,
      currency: 'PHP',
      items: [
        {
          id: '550e8400-e29b-41d4-a716-446655440001',
          originalDescription: 'A4 Bond Paper',
          normalizedDescription: null,
          quantity: null,
          originalSpecifications: null,
          normalizedSpecifications: null,
          unitPrice: {
            amount: '150.00',
            currency: 'USD',
          },
          lineTotal: null,
          sourceReferences: [],
        },
      ],
      subtotal: null,
      discounts: null,
      taxes: null,
      deliveryCharges: null,
      grandTotal: null,
      paymentTerms: null,
      deliveryTerms: null,
      sourceReferences: [],
    })

    expect(result.success).toBe(false)

    if (!result.success) {
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ['items', 0, 'unitPrice', 'currency'],
          message: 'Monetary currency must match the quotation currency',
        }),
      )
    }
  })

  it('rejects a financial summary with a different currency', () => {
    const result = supplierQuotationSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      supplierName: null,
      quotationReference: null,
      quotationDate: null,
      validUntil: null,
      currency: 'PHP',
      items: [],
      subtotal: {
        amount: '1500.00',
        currency: 'USD',
      },
      discounts: null,
      taxes: null,
      deliveryCharges: null,
      grandTotal: null,
      paymentTerms: null,
      deliveryTerms: null,
      sourceReferences: [],
    })

    expect(result.success).toBe(false)

    if (!result.success) {
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ['subtotal', 'currency'],
          message: 'Monetary currency must match the quotation currency',
        }),
      )
    }
  })

  it('rejects a fixed adjustment with a different currency', () => {
    const result = supplierQuotationSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      supplierName: null,
      quotationReference: null,
      quotationDate: null,
      validUntil: null,
      currency: 'PHP',
      items: [],
      subtotal: null,
      discounts: [
        {
          type: 'fixed',
          amount: {
            amount: '100.00',
            currency: 'USD',
          },
          originalDescription: 'Special discount',
        },
      ],
      taxes: null,
      deliveryCharges: null,
      grandTotal: null,
      paymentTerms: null,
      deliveryTerms: null,
      sourceReferences: [],
    })

    expect(result.success).toBe(false)

    if (!result.success) {
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ['discounts', 0],
          message: 'Adjustment currency must match the quotation currency',
        }),
      )
    }
  })

  it('rejects a percentage adjustment stated amount with a different currency', () => {
    const result = supplierQuotationSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      supplierName: null,
      quotationReference: null,
      quotationDate: null,
      validUntil: null,
      currency: 'PHP',
      items: [],
      subtotal: null,
      discounts: null,
      taxes: [
        {
          type: 'percentage',
          rate: '12',
          statedAmount: {
            amount: '180.00',
            currency: 'USD',
          },
          originalDescription: '12% VAT',
        },
      ],
      deliveryCharges: null,
      grandTotal: null,
      paymentTerms: null,
      deliveryTerms: null,
      sourceReferences: [],
    })

    expect(result.success).toBe(false)

    if (!result.success) {
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ['taxes', 0],
          message: 'Adjustment currency must match the quotation currency',
        }),
      )
    }
  })
})
