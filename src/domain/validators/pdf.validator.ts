// src/domain/validators/pdf.validator.ts

// Maximum PDF upload size: 20 MiB.
export const MAX_PDF_SIZE = 20 * 1024 * 1024

// Expected PDF file signature.
const PDF_SIGNATURE = '%PDF-'

export type PDFValidationResult =
  | {
      valid: true
      error: null
    }
  | {
      valid: false
      error: string
    }

// Validate an uploaded PDF file.
export async function validatePDFFile(
  file: File,
): Promise<PDFValidationResult> {
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    return {
      valid: false,
      error: 'File must have a .pdf extension',
    }
  }

  if (file.type !== 'application/pdf') {
    return {
      valid: false,
      error: 'File must have an application/pdf MIME type',
    }
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'PDF file cannot be empty',
    }
  }

  if (file.size > MAX_PDF_SIZE) {
    return {
      valid: false,
      error: 'PDF file exceeds the 20 MiB size limit',
    }
  }

  const header = await file.slice(0, PDF_SIGNATURE.length).text()

  if (header !== PDF_SIGNATURE) {
    return {
      valid: false,
      error: 'File does not contain a valid PDF signature',
    }
  }

  return {
    valid: true,
    error: null,
  }
}
