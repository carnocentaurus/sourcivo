import { describe, expect, it } from 'vitest'
import {
  extractedRFQSchema,
  extractedRFQItemSchema,
  extractedSupplierQuotationSchema,
} from './extraction.schema'

const validRFQItem = {
  originalDescription: 'A4 Bond Paper',
  quantity: {
    value: '100',
    unit: 'reams',
  },
  originalSpecifications: '80gsm, white',
  sourcePages: [1],
}

const validRFQ = {
  buyerName: 'ABC Corporation',
  referenceNumber: 'RFQ-2027-001',
  issueDate: '2027-01-01',
  closingDate: '2027-01-15',
  deliveryRequirements: 'Deliver to main office',
  purchasingConditions: 'Subject to inspection',
  items: [validRFQItem],
  sourcePages: [1],
}

const validQuotation = {
  supplierName: 'Supplier ABC',
  quotationReference: 'QUO-2027-001',
  quotationDate: '2027-01-02',
  validUntil: '2027-01-31',
  currency: 'PHP',
  items: [
    {
      originalDescription: 'A4 Bond Paper',
      quantity: {
        value: '100',
        unit: 'reams',
      },
      originalSpecifications: '80gsm, white',
      unitPrice: {
        amount: '150.00',
        currency: 'PHP',
      },
      lineTotal: {
        amount: '15000.00',
        currency: 'PHP',
      },
      sourcePages: [1],
    },
  ],
  subtotal: {
    amount: '15000.00',
    currency: 'PHP',
  },
  discounts: null,
  taxes: null,
  deliveryCharges: null,
  grandTotal: {
    amount: '15000.00',
    currency: 'PHP',
  },
  paymentTerms: '30 days',
  deliveryTerms: 'Within 7 working days',
  sourcePages: [1],
}

describe('extractedRFQItemSchema', () => {
  it('accepts a valid RFQ item', () => {
    expect(extractedRFQItemSchema.safeParse(validRFQItem).success).toBe(true)
  })

  it('rejects an empty item description', () => {
    expect(
      extractedRFQItemSchema.safeParse({
        ...validRFQItem,
        originalDescription: ' ',
      }).success,
    ).toBe(false)
  })

  it('rejects an empty source page array', () => {
    expect(
      extractedRFQItemSchema.safeParse({
        ...validRFQItem,
        sourcePages: [],
      }).success,
    ).toBe(false)
  })
})

describe('extractedRFQSchema', () => {
  it('accepts a valid RFQ extraction', () => {
    expect(extractedRFQSchema.safeParse(validRFQ).success).toBe(true)
  })

  it('accepts nullable fields when information is unavailable', () => {
    expect(
      extractedRFQSchema.safeParse({
        ...validRFQ,
        buyerName: null,
        referenceNumber: null,
        issueDate: null,
        closingDate: null,
        deliveryRequirements: null,
        purchasingConditions: null,
      }).success,
    ).toBe(true)
  })

  it('rejects an invalid issue date', () => {
    expect(
      extractedRFQSchema.safeParse({
        ...validRFQ,
        issueDate: 'not-a-date',
      }).success,
    ).toBe(false)
  })

  it('rejects an empty source page array', () => {
    expect(
      extractedRFQSchema.safeParse({
        ...validRFQ,
        sourcePages: [],
      }).success,
    ).toBe(false)
  })
})

describe('extractedSupplierQuotationSchema', () => {
  it('accepts a valid supplier quotation extraction', () => {
    expect(
      extractedSupplierQuotationSchema.safeParse(validQuotation).success,
    ).toBe(true)
  })

  it('accepts nullable fields when information is unavailable', () => {
    expect(
      extractedSupplierQuotationSchema.safeParse({
        ...validQuotation,
        supplierName: null,
        quotationReference: null,
        quotationDate: null,
        validUntil: null,
        currency: null,
        subtotal: null,
        discounts: null,
        taxes: null,
        deliveryCharges: null,
        grandTotal: null,
        paymentTerms: null,
        deliveryTerms: null,
      }).success,
    ).toBe(true)
  })

  it('rejects an invalid currency code', () => {
    expect(
      extractedSupplierQuotationSchema.safeParse({
        ...validQuotation,
        currency: 'peso',
      }).success,
    ).toBe(false)
  })

  it('rejects an invalid unit price amount', () => {
    expect(
      extractedSupplierQuotationSchema.safeParse({
        ...validQuotation,
        items: [
          {
            ...validQuotation.items[0],
            unitPrice: {
              amount: 'invalid',
              currency: 'PHP',
            },
          },
        ],
      }).success,
    ).toBe(false)
  })

  it('rejects an empty item source page array', () => {
    expect(
      extractedSupplierQuotationSchema.safeParse({
        ...validQuotation,
        items: [
          {
            ...validQuotation.items[0],
            sourcePages: [],
          },
        ],
      }).success,
    ).toBe(false)
  })

  it('rejects an empty quotation source page array', () => {
    expect(
      extractedSupplierQuotationSchema.safeParse({
        ...validQuotation,
        sourcePages: [],
      }).success,
    ).toBe(false)
  })
})
