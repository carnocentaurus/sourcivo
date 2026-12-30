// src/domain/schemas/comparison.schema.ts

import { z } from 'zod'
import {
  moneySchema,
  quantitySchema,
  sourceReferenceSchema,
} from './common.schema'

// A supplier's response to an individual RFQ item.
export const supplierOfferSchema = z.object({
  supplierQuotationId: z.uuid(),
  quotationItemId: z.uuid().nullable(),

  matchStatus: z.enum([
    'matched',
    'needs_review',
    'unmatched',
  ]),

  matchExplanation: z.string().nullable(),

  quantity: quantitySchema.nullable(),
  unitPrice: moneySchema.nullable(),
  lineTotal: moneySchema.nullable(),

  sourceReferences: z.array(sourceReferenceSchema),
})

export const discrepancySchema = z.object({
  type: z.enum([
    'missing_item',
    'additional_item',
    'specification_mismatch',
    'quantity_difference',
    'unit_difference',
    'missing_information',
    'arithmetic_inconsistency',
    'uncertain_match',
  ]),

  severity: z.enum([
    'info',
    'warning',
    'critical',
  ]),

  description: z.string(),

  sourceReferences: z.array(sourceReferenceSchema),
})

export const comparisonItemSchema = z.object({
  rfqItemId: z.uuid(),

  supplierOffers: z.array(supplierOfferSchema),

  discrepancies: z.array(discrepancySchema),
})

// An item offered by a supplier that was not requested in the RFQ.
export const additionalItemSchema = z.object({
  supplierQuotationId: z.uuid(),
  quotationItemId: z.uuid(),
})

export const comparisonSchema = z.object({
  id: z.uuid(),

  rfqId: z.uuid(),

  supplierQuotationIds: z.array(z.uuid()).min(2).refine(
    (ids) => new Set(ids).size === ids.length,
    'Supplier quotation IDs must be unique',
  ),

  items: z.array(comparisonItemSchema),

  additionalItems: z.array(additionalItemSchema),

  discrepancies: z.array(discrepancySchema),
}).superRefine((comparison, ctx) => {
  const quotationIds = new Set(comparison.supplierQuotationIds)

  comparison.items.forEach((item, itemIndex) => {
    const seenQuotationIds = new Set<string>();

    item.supplierOffers.forEach((offer, offerIndex) => {
      if (seenQuotationIds.has(offer.supplierQuotationId)) {
        ctx.addIssue({
          code: 'custom',
          path: [
            'items',
            itemIndex,
            'supplierOffers',
            offerIndex,
            'supplierQuotationId',
          ],
          message: 'Duplicate supplier offer for this RFQ item',
        })
      } else {
        seenQuotationIds.add(offer.supplierQuotationId)
      }

      if (!quotationIds.has(offer.supplierQuotationId)) {
        ctx.addIssue({
          code: 'custom',
          path: [
            'items',
            itemIndex,
            'supplierOffers',
            offerIndex,
            'supplierQuotationId',
          ],
          message: 'Supplier offer references a quotation not included in this comparison',
        })
      }
    })
  })

  comparison.additionalItems.forEach((item, itemIndex) => {
    if (!quotationIds.has(item.supplierQuotationId)) {
      ctx.addIssue({
        code: 'custom',
        path: ['additionalItems', itemIndex, 'supplierQuotationId'],
        message: 'Additional item references a quotation not included in this comparison',
      })
    }
  })
})

// Inferred TypeScript type.
export type SupplierOffer = z.infer<typeof supplierOfferSchema>
export type Discrepancy = z.infer<typeof discrepancySchema>
export type ComparisonItem = z.infer<typeof comparisonItemSchema>
export type AdditionalItem = z.infer<typeof additionalItemSchema>
export type Comparison = z.infer<typeof comparisonSchema>
