// src/domain/schemas/common.schema.ts

import { z } from 'zod'

// Decimal values are stored as strings to avoid floating-point precision loss.
export const decimalStringSchema = z.string().regex(
  /^-?\d+(\.\d+)?$/,
  'Must be a valid decimal string',
)

// ISO 4217 currency code format, e.g. PHP, USD, EUR.
export const currencyCodeSchema = z.string().regex(
  /^[A-Z]{3}$/,
  'Currency must be a three-letter uppercase code',
)

// Monetary value and its currency.
export const moneySchema = z.object({
  amount: decimalStringSchema,
  currency: currencyCodeSchema,
})

// Represents a fixed monetary adjustment or a percentage-based adjustment.
export const adjustmentSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('fixed'),
    amount: moneySchema,
    originalDescription: z.string().nullable(),
  }),

  z.object({
    type: z.literal('percentage'),
    rate: decimalStringSchema,
    statedAmount: moneySchema.nullable(),
    originalDescription: z.string().nullable(),
  }),
])

// Quantity and its original unit of measurement.
export const quantitySchema = z.object({
  value: decimalStringSchema,
  unit: z.string().trim().min(1),
})

// Reference to the original source document and page.
export const sourceReferenceSchema = z.object({
  documentId: z.uuid(),
  pageNumber: z.number().int().positive(),
  excerpt: z.string().optional(),
})

// Inferred TypeScript types.
export type Money = z.infer<typeof moneySchema>
export type Adjustment = z.infer<typeof adjustmentSchema>
export type Quantity = z.infer<typeof quantitySchema>
export type SourceReference = z.infer<typeof sourceReferenceSchema>
