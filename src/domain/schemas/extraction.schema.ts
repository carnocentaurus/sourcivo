// src/domain/schemas/extraction.schema.ts

import { z } from 'zod'
import {
  adjustmentSchema,
  currencyCodeSchema,
  moneySchema,
  quantitySchema,
} from './common.schema'

// Page numbers where the extracted information appears.
export const extractionSourcePagesSchema = z.array(
  z.number().int().positive(),
)

// Shared fields used by RFQ and quotation extraction.
export const extractionCommonSchema = z.object({
  sourcePages: extractionSourcePagesSchema,
})

// Reuse existing domain schemas for consistent data validation.
export const extractedQuantitySchema = quantitySchema
export const extractedMoneySchema = moneySchema
export const extractedAdjustmentSchema = adjustmentSchema
export const extractedCurrencySchema = currencyCodeSchema

// Individual item extracted from an RFQ.
export const extractedRFQItemSchema = z.object({
  originalDescription: z.string().trim().min(1),
  quantity: extractedQuantitySchema.nullable(),
  originalSpecifications: z.string().nullable(),
  sourcePages: extractionSourcePagesSchema,
})
