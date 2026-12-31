// src/domain/services/pdf/pdf.service.ts

import { GlobalWorkerOptions } from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

// Configure the PDF.js worker.
GlobalWorkerOptions.workerSrc = pdfWorker
