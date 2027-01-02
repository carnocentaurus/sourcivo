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
