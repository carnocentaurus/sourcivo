// src/domain/schemas/document.schema.ts

import { z } from 'zod'

// Metadata for an uploaded PDF document.
export const documentSchema = z.object({
  id: z.uuid(),
  filename: z.string().trim().min(1),
  mimeType: z.literal('application/pdf'),
  sizeBytes: z.number().int().positive(),
  role: z.enum([
    'rfq',
    'supplier_quotation',
  ]),
})

// Inferred TypeScript type.
export type Document = z.infer<typeof documentSchema>
