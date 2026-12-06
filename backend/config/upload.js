import fs from 'fs'
import os from 'os'
import path from 'path'
import { fileURLToPath } from 'url'
import multer from 'multer'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export const DOCUMENTS_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'sahulat-uploads', 'documents')
  : path.join(__dirname, '..', 'uploads', 'documents')

const ensureDocumentsDir = () => {
  if (!fs.existsSync(DOCUMENTS_DIR)) {
    fs.mkdirSync(DOCUMENTS_DIR, { recursive: true })
  }
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
])

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf'])

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    try {
      ensureDocumentsDir()
      cb(null, DOCUMENTS_DIR)
    } catch (error) {
      cb(error)
    }
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`
    cb(null, `doc-${uniqueSuffix}${ext}`)
  },
})

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase()
  if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
    return cb(new Error('Invalid file type. Only JPG, PNG, WEBP, and PDF files are allowed.'))
  }
  return cb(null, true)
}

export const uploadDocuments = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max per document
    files: 5,
  },
})
