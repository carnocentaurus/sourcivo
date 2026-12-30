// src/domain/schemas/rfq.schema.ts


import { z } from 'zod'
import {
  quantitySchema,
  sourceReferenceSchema,
} from './common.schema'

// An individual product or service requested in the RFQ.
export const rfqItemSchema = z.object({
  id: z.uuid(),
  originalDescription: z.string().trim().min(1),
  normalizedDescription: z.string().nullable(),
  quantity: quantitySchema.nullable(),
  originalSpecifications: z.string().nullable(),
  normalizedSpecifications: z.string().nullable(),
  sourceReferences: z.array(sourceReferenceSchema),
})

// The complete Request for Quotation.
export const rfqSchema = z.object({
  id: z.uuid(),
  buyerName: z.string().nullable(),
  referenceNumber: z.string().nullable(),
  issueDate: z.iso.date().nullable(),
  closingDate: z.iso.date().nullable(),
  deliveryRequirements: z.string().nullable(),
  purchasingConditions: z.string().nullable(),
  items: z.array(rfqItemSchema),
  sourceReferences: z.array(sourceReferenceSchema),
}).superRefine((rfq, ctx) => {
  if (
    rfq.issueDate &&
    rfq.closingDate &&
    rfq.closingDate < rfq.issueDate
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['closingDate'],
      message: 'Closing date cannot be earlier than issue date',
    })
  }
})

// Inferred TypeScript types.
export type RFQItem = z.infer<typeof rfqItemSchema>
export type RFQ = z.infer<typeof rfqSchema>
