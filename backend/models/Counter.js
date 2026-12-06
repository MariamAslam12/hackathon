import mongoose from 'mongoose'

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
})

const Counter = mongoose.model('Counter', counterSchema)

export const getNextTrackingNumber = async () => {
  const year = new Date().getFullYear()
  const key = `booking_${year}`
  const counter = await Counter.findByIdAndUpdate(
    key,
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true },
  )
  const padded = String(counter.seq).padStart(4, '0')
  return `SH-${year}-${padded}`
}

export const getNextTransactionId = async () => {
  const year = new Date().getFullYear()
  const key = `payment_${year}`
  const counter = await Counter.findByIdAndUpdate(
    key,
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true },
  )
  const padded = String(counter.seq).padStart(6, '0')
  return `TXN-${year}-${padded}`
}

export default Counter
