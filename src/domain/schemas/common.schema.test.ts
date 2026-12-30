import { describe, expect, it } from 'vitest'
import { 
  adjustmentSchema, 
  currencyCodeSchema, 
  decimalStringSchema, 
  moneySchema,
  quantitySchema,
  sourceReferenceSchema,
} from './common.schema'

describe('decimalStringSchema', () => {
  it.each([
    '100',
    '100.50',
    '-25.75',
    '0.001',
  ])('accepts valid decimal string: %s', (value) => {
    expect(decimalStringSchema.safeParse(value).success).toBe(true)
  })

  it.each([
    '',
    '.50',
    '100.',
    '1,000.00',
    'abc',
    '10.25.50',
  ])('rejects invalid decimal string: %s', (value) => {
    expect(decimalStringSchema.safeParse(value).success).toBe(false)
  })
})

describe('currencyCodeSchema', () => {
  it.each([
    'PHP',
    'USD',
    'EUR',
  ])('accepts valid currency code: %s', (value) => {
    expect(currencyCodeSchema.safeParse(value).success).toBe(true)
  })

  it.each([
    '',
    'php',
    'Php',
    'US',
    'USDD',
    '123',
    'P1H',
  ])('rejects invalid currency code: %s', (value) => {
    expect(currencyCodeSchema.safeParse(value).success).toBe(false)
  })
})

describe('moneySchema', () => {
  it.each([
    { amount: '100.50', currency: 'PHP' },
    { amount: '250', currency: 'USD' },
    { amount: '-25.75', currency: 'EUR' },
  ])('accepts valid monetary value: %o', (value) => {
    expect(moneySchema.safeParse(value).success).toBe(true)
  })

  it.each([
    { amount: 'abc', currency: 'PHP' },
    { amount: '100.', currency: 'USD' },
    { amount: '100.50', currency: 'php' },
    { amount: '100.50', currency: 'US' },
    { amount: '100.50' },
    { currency: 'PHP' },
    {},
  ])('rejects invalid monetary value: %o', (value) => {
    expect(moneySchema.safeParse(value).success).toBe(false)
  })
})

describe('adjustmentSchema', () => {
  it.each([
    {
      type: 'fixed',
      amount: { amount: '100.50', currency: 'PHP' },
      originalDescription: 'Fixed discount',
    },
    {
      type: 'percentage',
      rate: '10',
      statedAmount: { amount: '50', currency: 'PHP' },
      originalDescription: '10% discount',
    },
    {
      type: 'percentage',
      rate: '5.5',
      statedAmount: null,
      originalDescription: null,
    },
  ])('accepts valid adjustment: %o', (value) => {
    expect(adjustmentSchema.safeParse(value).success).toBe(true)
  })

  it.each([
    {
      type: 'fixed',
      amount: { amount: '100', currency: 'PHP' },
    },
    {
      type: 'percentage',
      rate: '10',
      statedAmount: null,
    },
    {
      type: 'percentage',
      rate: 'invalid',
      statedAmount: null,
      originalDescription: null,
    },
    {
      type: 'percentage',
      rate: '10',
      statedAmount: { amount: '100.', currency: 'PHP' },
      originalDescription: null,
    },
    {
      type: 'unknown',
      originalDescription: null,
    },
    {},
  ])('rejects invalid adjustment: %o', (value) => {
    expect(adjustmentSchema.safeParse(value).success).toBe(false)
  })
})

describe('quantitySchema', () => {
  it.each([
    { value: '10', unit: 'pcs' },
    { value: '2.5', unit: 'kg' },
    { value: '100', unit: 'boxes' },
  ])('accepts valid quantity: %o', (value) => {
    expect(quantitySchema.safeParse(value).success).toBe(true)
  })

  it.each([
    { value: 'abc', unit: 'pcs' },
    { value: '10.', unit: 'kg' },
    { value: '10', unit: '' },
    { value: '10', unit: '   ' },
    { value: '10' },
    { unit: 'pcs' },
    {},
  ])('rejects invalid quantity: %o', (value) => {
    expect(quantitySchema.safeParse(value).success).toBe(false)
  })

  it('trims whitespace around the unit', () => {
    const result = quantitySchema.parse({
      value: '10',
      unit: ' pcs ',
    })

    expect(result.unit).toBe('pcs')
  })
})

describe('sourceReferenceSchema', () => {
  it.each([
    {
      documentId: '550e8400-e29b-41d4-a716-446655440000',
      pageNumber: 1,
    },
    {
      documentId: '550e8400-e29b-41d4-a716-446655440000',
      pageNumber: 5,
      excerpt: 'Requested quantity: 100 pcs',
    },
  ])('accepts valid source reference: %o', (value) => {
    expect(sourceReferenceSchema.safeParse(value).success).toBe(true)
  })

  it.each([
    {
      documentId: 'invalid-uuid',
      pageNumber: 1,
    },
    {
      documentId: '550e8400-e29b-41d4-a716-446655440000',
      pageNumber: 0,
    },
    {
      documentId: '550e8400-e29b-41d4-a716-446655440000',
      pageNumber: -1,
    },
    {
      documentId: '550e8400-e29b-41d4-a716-446655440000',
      pageNumber: 1.5,
    },
    {
      documentId: '550e8400-e29b-41d4-a716-446655440000',
    },
    {
      pageNumber: 1,
    },
    {},
  ])('rejects invalid source reference: %o', (value) => {
    expect(sourceReferenceSchema.safeParse(value).success).toBe(false)
  })
})
