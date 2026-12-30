import { describe, expect, it } from 'vitest'
import {
  additionalItemSchema,
  comparisonItemSchema,
  comparisonSchema,
  discrepancySchema,
  supplierOfferSchema,
} from './comparison.schema'

const validSupplierOffer = {
  supplierQuotationId: '550e8400-e29b-41d4-a716-446655440000',
  quotationItemId: '550e8400-e29b-41d4-a716-446655440001',
  matchStatus: 'matched' as const,
  matchExplanation: 'Product description and specifications correspond.',
  quantity: {
    value: '10',
    unit: 'pieces',
  },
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
      documentId: '550e8400-e29b-41d4-a716-446655440002',
      pageNumber: 1,
    },
  ],
}

describe('supplierOfferSchema', () => {
  it('accepts a valid supplier offer', () => {
    const result = supplierOfferSchema.safeParse(validSupplierOffer)

    expect(result.success).toBe(true)
  })

  it('accepts nullable fields', () => {
    const result = supplierOfferSchema.safeParse({
      ...validSupplierOffer,
      quotationItemId: null,
      matchExplanation: null,
      quantity: null,
      unitPrice: null,
      lineTotal: null,
    })

    expect(result.success).toBe(true)
  })

  it.each([
    'matched',
    'needs_review',
    'unmatched',
  ] as const)('accepts match status: %s', (matchStatus) => {
    const result = supplierOfferSchema.safeParse({
      ...validSupplierOffer,
      matchStatus,
    })

    expect(result.success).toBe(true)
  })

  it('rejects an invalid supplier quotation ID', () => {
    const result = supplierOfferSchema.safeParse({
      ...validSupplierOffer,
      supplierQuotationId: 'invalid-uuid',
    })

    expect(result.success).toBe(false)
  })

  it('rejects an invalid match status', () => {
    const result = supplierOfferSchema.safeParse({
      ...validSupplierOffer,
      matchStatus: 'possible',
    })

    expect(result.success).toBe(false)
  })

  it('rejects an invalid quantity', () => {
    const result = supplierOfferSchema.safeParse({
      ...validSupplierOffer,
      quantity: {
        value: 'ten',
        unit: 'pieces',
      },
    })

    expect(result.success).toBe(false)
  })

  it('rejects an invalid monetary value', () => {
    const result = supplierOfferSchema.safeParse({
      ...validSupplierOffer,
      unitPrice: {
        amount: 'invalid',
        currency: 'PHP',
      },
    })

    expect(result.success).toBe(false)
  })

  it('rejects an invalid source reference', () => {
    const result = supplierOfferSchema.safeParse({
      ...validSupplierOffer,
      sourceReferences: [
        {
          documentId: 'invalid-uuid',
          pageNumber: 1,
        },
      ],
    })

    expect(result.success).toBe(false)
  })
})

describe('discrepancySchema', () => {
  const validDiscrepancy = {
    type: 'missing_item' as const,
    severity: 'warning' as const,
    description: 'The supplier did not include the requested item.',
    sourceReferences: [
      {
        documentId: '550e8400-e29b-41d4-a716-446655440002',
        pageNumber: 1,
      },
    ],
  }

  it('accepts a valid discrepancy', () => {
    const result = discrepancySchema.safeParse(validDiscrepancy)

    expect(result.success).toBe(true)
  })

  it.each([
    'missing_item',
    'additional_item',
    'specification_mismatch',
    'quantity_difference',
    'unit_difference',
    'missing_information',
    'arithmetic_inconsistency',
    'uncertain_match',
  ] as const)('accepts discrepancy type: %s', (type) => {
    const result = discrepancySchema.safeParse({
      ...validDiscrepancy,
      type,
    })

    expect(result.success).toBe(true)
  })

  it.each([
    'info',
    'warning',
    'critical',
  ] as const)('accepts severity: %s', (severity) => {
    const result = discrepancySchema.safeParse({
      ...validDiscrepancy,
      severity,
    })

    expect(result.success).toBe(true)
  })

  it('rejects an invalid discrepancy type', () => {
    const result = discrepancySchema.safeParse({
      ...validDiscrepancy,
      type: 'price_difference',
    })

    expect(result.success).toBe(false)
  })

  it('rejects an invalid severity', () => {
    const result = discrepancySchema.safeParse({
      ...validDiscrepancy,
      severity: 'urgent',
    })

    expect(result.success).toBe(false)
  })

  it('rejects an invalid source reference', () => {
    const result = discrepancySchema.safeParse({
      ...validDiscrepancy,
      sourceReferences: [
        {
          documentId: 'invalid-uuid',
          pageNumber: 1,
        },
      ],
    })

    expect(result.success).toBe(false)
  })
})

describe('comparisonItemSchema', () => {
  const validComparisonItem = {
    rfqItemId: '550e8400-e29b-41d4-a716-446655440003',
    supplierOffers: [
      validSupplierOffer,
    ],
    discrepancies: [],
  }

  it('accepts a valid comparison item', () => {
    const result = comparisonItemSchema.safeParse(validComparisonItem)

    expect(result.success).toBe(true)
  })

  it('accepts empty supplier offers and discrepancies', () => {
    const result = comparisonItemSchema.safeParse({
      ...validComparisonItem,
      supplierOffers: [],
      discrepancies: [],
    })

    expect(result.success).toBe(true)
  })

  it('rejects an invalid RFQ item ID', () => {
    const result = comparisonItemSchema.safeParse({
      ...validComparisonItem,
      rfqItemId: 'invalid-uuid',
    })

    expect(result.success).toBe(false)
  })

  it('rejects an invalid supplier offer', () => {
    const result = comparisonItemSchema.safeParse({
      ...validComparisonItem,
      supplierOffers: [
        {
          ...validSupplierOffer,
          matchStatus: 'possible',
        },
      ],
    })

    expect(result.success).toBe(false)
  })

  it('rejects an invalid discrepancy', () => {
    const result = comparisonItemSchema.safeParse({
      ...validComparisonItem,
      discrepancies: [
        {
          type: 'price_difference',
          severity: 'warning',
          description: 'Invalid discrepancy type.',
          sourceReferences: [],
        },
      ],
    })

    expect(result.success).toBe(false)
  })
})

describe('additionalItemSchema', () => {
  const validAdditionalItem = {
    supplierQuotationId: '550e8400-e29b-41d4-a716-446655440000',
    quotationItemId: '550e8400-e29b-41d4-a716-446655440001',
  }

  it('accepts a valid additional item', () => {
    const result = additionalItemSchema.safeParse(validAdditionalItem)

    expect(result.success).toBe(true)
  })

  it('rejects an invalid supplier quotation ID', () => {
    const result = additionalItemSchema.safeParse({
      ...validAdditionalItem,
      supplierQuotationId: 'invalid-uuid',
    })

    expect(result.success).toBe(false)
  })

  it('rejects an invalid quotation item ID', () => {
    const result = additionalItemSchema.safeParse({
      ...validAdditionalItem,
      quotationItemId: 'invalid-uuid',
    })

    expect(result.success).toBe(false)
  })
})

describe('comparisonSchema', () => {
  const quotationId1 = '550e8400-e29b-41d4-a716-446655440000'
  const quotationId2 = '550e8400-e29b-41d4-a716-446655440004'

  const validComparison = {
    id: '550e8400-e29b-41d4-a716-446655440005',
    rfqId: '550e8400-e29b-41d4-a716-446655440006',
    supplierQuotationIds: [
      quotationId1,
      quotationId2,
    ],
    items: [
      {
        rfqItemId: '550e8400-e29b-41d4-a716-446655440003',
        supplierOffers: [
          validSupplierOffer,
          {
            ...validSupplierOffer,
            supplierQuotationId: quotationId2,
          },
        ],
        discrepancies: [],
      },
    ],
    additionalItems: [
      {
        supplierQuotationId: quotationId1,
        quotationItemId: '550e8400-e29b-41d4-a716-446655440007',
      },
    ],
    discrepancies: [],
  }

  it('accepts a valid comparison', () => {
    const result = comparisonSchema.safeParse(validComparison)

    expect(result.success).toBe(true)
  })

  it('accepts empty items, additional items, and discrepancies', () => {
    const result = comparisonSchema.safeParse({
      ...validComparison,
      items: [],
      additionalItems: [],
      discrepancies: [],
    })

    expect(result.success).toBe(true)
  })

  it('rejects fewer than two supplier quotations', () => {
    const result = comparisonSchema.safeParse({
      ...validComparison,
      supplierQuotationIds: [quotationId1],
    })

    expect(result.success).toBe(false)
  })

  it('rejects duplicate supplier quotation IDs', () => {
    const result = comparisonSchema.safeParse({
      ...validComparison,
      supplierQuotationIds: [
        quotationId1,
        quotationId1,
      ],
    })

    expect(result.success).toBe(false)
  })

  it('rejects a supplier offer referencing an unknown quotation', () => {
    const result = comparisonSchema.safeParse({
      ...validComparison,
      items: [
        {
          ...validComparison.items[0],
          supplierOffers: [
            {
              ...validSupplierOffer,
              supplierQuotationId: '550e8400-e29b-41d4-a716-446655440008',
            },
          ],
        },
      ],
    })

    expect(result.success).toBe(false)
  })

  it('rejects duplicate supplier offers for the same RFQ item', () => {
    const result = comparisonSchema.safeParse({
      ...validComparison,
      items: [
        {
          ...validComparison.items[0],
          supplierOffers: [
            validSupplierOffer,
            validSupplierOffer,
          ],
        },
      ],
    })

    expect(result.success).toBe(false)
  })

  it('rejects an additional item referencing an unknown quotation', () => {
    const result = comparisonSchema.safeParse({
      ...validComparison,
      additionalItems: [
        {
          supplierQuotationId: '550e8400-e29b-41d4-a716-446655440008',
          quotationItemId: '550e8400-e29b-41d4-a716-446655440007',
        },
      ],
    })

    expect(result.success).toBe(false)
  })
})
