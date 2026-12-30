// src/domain/schemas/quotation.schema.ts

import { z } from 'zod'
import {
  adjustmentSchema,
  currencyCodeSchema,
  moneySchema,
  quantitySchema,
  sourceReferenceSchema,
} from './common.schema'

// An individual product or service offered in a supplier quotation.
export const quotationItemSchema = z.object({
  id: z.uuid(),
  originalDescription: z.string().trim().min(1),
  normalizedDescription: z.string().nullable(),
  quantity: quantitySchema.nullable(),
  originalSpecifications: z.string().nullable(),
  normalizedSpecifications: z.string().nullable(),
  unitPrice: moneySchema.nullable(),
  lineTotal: moneySchema.nullable(),
  sourceReferences: z.array(sourceReferenceSchema),
})

// A complete supplier quotation submitted in response to an RFQ.
export const supplierQuotationSchema = z.object({
  id: z.uuid(),
  supplierName: z.string().nullable(),
  quotationReference: z.string().nullable(),
  quotationDate: z.iso.date().nullable(),
  validUntil: z.iso.date().nullable(),
  currency: currencyCodeSchema.nullable(),

  items: z.array(quotationItemSchema),

  // Financial summary
  subtotal: moneySchema.nullable(),
  discounts: z.array(adjustmentSchema).nullable(),
  taxes: z.array(adjustmentSchema).nullable(),
  deliveryCharges: moneySchema.nullable(),
  grandTotal: moneySchema.nullable(),

  // Commercial terms
  paymentTerms: z.string().nullable(),
  deliveryTerms: z.string().nullable(),

  sourceReferences: z.array(sourceReferenceSchema),
}).superRefine((quotation, ctx) => {
  quotation.items.forEach((item, itemIndex) => {
    const monetaryFields = [
      { field: 'unitPrice', value: item.unitPrice },
      { field: 'lineTotal', value: item.lineTotal },
    ] as const

    monetaryFields.forEach(({ field, value }) => {
      if (
        quotation.currency &&
        value &&
        value.currency !== quotation.currency
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['items', itemIndex, field, 'currency'],
          message: 'Monetary currency must match the quotation currency',
        })
      }
    })
  })

  const monetaryFields = [
    { field: 'subtotal', value: quotation.subtotal },
    { field: 'deliveryCharges', value: quotation.deliveryCharges },
    { field: 'grandTotal', value: quotation.grandTotal },
  ] as const

  monetaryFields.forEach(({ field, value }) => {
    if (
      quotation.currency &&
      value &&
      value.currency !== quotation.currency
    ) {
      ctx.addIssue({
        code: 'custom',
        path: [field, 'currency'],
        message: 'Monetary currency must match the quotation currency',
      })
    }
  })

  const adjustments = [
    { field: 'discounts', values: quotation.discounts },
    { field: 'taxes', values: quotation.taxes },
  ] as const

  adjustments.forEach(({ field, values }) => {
    values?.forEach((adjustment, adjustmentIndex) => {
      const amount =
        adjustment.type === 'fixed'
          ? adjustment.amount
          : adjustment.statedAmount

      if (
        quotation.currency &&
        amount &&
        amount.currency !== quotation.currency
      ) {
        ctx.addIssue({
          code: 'custom',
          path: [field, adjustmentIndex],
          message: 'Adjustment currency must match the quotation currency',
        })
      }
    })
  })

  if (
    quotation.quotationDate &&
    quotation.validUntil &&
    quotation.validUntil < quotation.quotationDate
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['validUntil'],
      message: 'Quotation validity date cannot be earlier than quotation date',
    })
  }
})

// Inferred TypeScript types.
export type QuotationItem = z.infer<typeof quotationItemSchema>
export type SupplierQuotation = z.infer<typeof supplierQuotationSchema>
