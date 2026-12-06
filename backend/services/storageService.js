import fs from 'fs'
import path from 'path'
import { v2 as cloudinary } from 'cloudinary'
import { DOCUMENTS_DIR } from '../config/upload.js'

const isCloudinaryConfigured = () => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  )
}

const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  })
}

export const storePrivateDocument = async (file) => {
  if (isCloudinaryConfigured()) {
    configureCloudinary()
    const result = await cloudinary.uploader.upload(file.path, {
      folder: 'sahulat/provider-documents',
      type: 'authenticated',
      resource_type: 'auto',
    })
    fs.unlink(file.path, () => {})
    return {
      storageType: 'cloudinary',
      filePath: result.secure_url,
      cloudinaryPublicId: result.public_id,
    }
  }

  return {
    storageType: 'local',
    filePath: path.basename(file.filename),
    cloudinaryPublicId: '',
  }
}

export const resolveLocalDocumentPath = (storedFilename) => {
  const safeName = path.basename(storedFilename)
  return path.join(DOCUMENTS_DIR, safeName)
}

export const getSignedCloudinaryUrl = (publicId) => {
  configureCloudinary()
  return cloudinary.url(publicId, {
    type: 'authenticated',
    sign_url: true,
    secure: true,
  })
}
