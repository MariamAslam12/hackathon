import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { GoogleGenAI } from '@google/genai'
import Service from '../models/Service.js'
import Booking from '../models/Booking.js'
import Customer from '../models/Customer.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const FAQ_PATH = path.join(__dirname, '..', 'seed', 'data', 'sahulat_policies_faq.md')

const loadFaqText = () => {
  try {
    return fs.readFileSync(FAQ_PATH, 'utf-8')
  } catch {
    return 'Sahulat Help Centre Policies unavailable.'
  }
}

const buildRuleBasedResponse = ({ message, services, customerBookings, faqText }) => {
  const q = message.toLowerCase()

  // 1. Check customer's own booking status inquiry
  const trackingMatch = message.match(/(SH-\d{4}-\d{4}|B\d{6})/i)
  if (trackingMatch) {
    const code = trackingMatch[0].toUpperCase()
    const found = customerBookings.find((b) => b.trackingNumber.toUpperCase() === code)
    if (found) {
      return `Booking **${found.trackingNumber}** (${found.service?.serviceName || 'Service'}) is currently **${found.status}**. Scheduled for ${found.scheduledDate} at ${found.scheduledTime} in ${found.area}. Payment status: **${found.paymentStatus}** (Rs. ${found.quotedPricePkr?.toLocaleString()}).`
    }
    return `I could not find booking **${code}** under your account. Please verify the tracking number in "My Bookings".`
  }

  if (q.includes('my booking') || q.includes('bookings') || q.includes('status') || q.includes('track')) {
    if (customerBookings.length === 0) {
      return 'You do not have any bookings yet. Browse Services and click "Book Now" to schedule your first service!'
    }
    const latest = customerBookings
      .slice(0, 3)
      .map(
        (b) =>
          `• **${b.trackingNumber}** — ${b.service?.serviceName || 'Service'} (${b.status}, Rs. ${b.quotedPricePkr?.toLocaleString()})`,
      )
      .join('\n')
    return `Here are your latest bookings:\n${latest}\n\nOpen "My Bookings" to view live tracking timelines or pay with your Sahulat Wallet.`
  }

  // 2. Policy & FAQ grounded responses from sahulat_policies_faq.md
  if (q.includes('refund') || q.includes('no-show') || q.includes('no show')) {
    return 'According to **Sahulat Refund Policy**:\n• Full refund if the provider does not arrive within **60 minutes** of the booked slot (No-show).\n• Partial refund (up to **50%**) if work is left incomplete, after review by support within 48 hours.\n• Completed and rated bookings are not refundable after **7 days**.\n• Refunds return to the original payment method within **3–5 working days** (Raast/wallets) or **7 days** (card).'
  }

  if (q.includes('cancel') || q.includes('reschedul') || q.includes('fee')) {
    return 'According to **Sahulat Cancellation & Rescheduling Policy**:\n• **Free cancellation or reschedule** up to **2 hours** before the booked slot.\n• Late cancellation fee: **PKR 200** for home services, and **none** for health or education services.'
  }

  if (q.includes('pay') || q.includes('wallet') || q.includes('jazzcash') || q.includes('easypaisa') || q.includes('raast')) {
    return 'Sahulat accepts **Sahulat Wallet (simulated demo payments)**, **Raast**, **JazzCash**, **Easypaisa**, **Debit/Credit Card**, and **Cash on Service**. If money is deducted on a failed payment, it is auto-reversed within 24 hours.'
  }

  if (q.includes('safe') || q.includes('verif') || q.includes('female')) {
    return 'All providers showing a **Verified** badge have passed ID checks reviewed by Sahulat Admin. Customers may also request a **female provider** for home visits where available.'
  }

  if (q.includes('how') && q.includes('book')) {
    return 'Booking on Sahulat takes 4 easy steps:\n1. Choose a service from **Services**.\n2. Pick a **Verified Provider** in your Karachi area.\n3. Select your date, time slot, address, and problem details.\n4. Confirm your booking to get a tracking number (e.g. `SH-2026-0001`) and pay via **Sahulat Wallet**.'
  }

  if (q.includes('support') || q.includes('hours') || q.includes('help')) {
    return 'Sahulat Helper AI is available **24/7**. Human support is available **9am–9pm**, and urgent safety issues are escalated immediately.'
  }

  // 3. Match services in catalog
  const matchedServices = services.filter(
    (s) =>
      q.includes(s.serviceName.toLowerCase()) ||
      q.includes(s.category.toLowerCase()) ||
      (s.tags || []).some((t) => q.includes(t.toLowerCase())),
  )

  if (matchedServices.length > 0) {
    const list = matchedServices
      .slice(0, 4)
      .map(
        (s) =>
          `• **${s.serviceName}** (${s.category}) — Rs. ${s.minPricePkr.toLocaleString()} to Rs. ${s.maxPricePkr.toLocaleString()}`,
      )
      .join('\n')
    return `Here are matching services on Sahulat:\n${list}\n\nVisit the **Services** page to choose a verified provider and book!`
  }

  return `I am **Sahulat Helper** (grounded in Sahulat Help Centre policies). I can help you:\n• Find services (AC Repair, Electrician, Plumber, Deep Cleaning, Healthcare, Tutoring, Beauty)\n• Explain **cancellation & refund policies**\n• Check your **booking status** (just mention your tracking number like \`SH-2026-0001\`)\n• Guide you through **booking or Sahulat Wallet payments**`
}

/**
 * POST /api/assistant/chat
 */
export const chatWithAssistant = async (req, res, next) => {
  try {
    const { message } = req.body
    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: 'Please enter a question for Sahulat Helper' })
    }

    const faqText = loadFaqText()
    const services = await Service.find({ isActive: true })
      .select('serviceName category minPricePkr maxPricePkr tags')
      .lean()

    let customerBookings = []
    if (req.user) {
      const cust = await Customer.findOne({ user: req.user._id }, '_id').lean()
      const filter = cust
        ? { $or: [{ customerUser: req.user._id }, { customer: cust._id }] }
        : { customerUser: req.user._id }
      customerBookings = await Booking.find(filter)
        .populate('service', 'serviceName category')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean()
    }

    // Try Gemini API only when GEMINI_API_KEY is configured
    const apiKey = process.env.GEMINI_API_KEY?.trim()
    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey })
        const bookingContext = customerBookings.length
          ? customerBookings
              .map(
                (b) =>
                  `${b.trackingNumber}: ${b.service?.serviceName || 'Service'}, status=${b.status}, price=PKR ${b.quotedPricePkr}, date=${b.scheduledDate} ${b.scheduledTime}, area=${b.area}, payment=${b.paymentStatus}`,
              )
              .join('\n')
          : 'No active bookings found for this user.'

        const serviceContext = services
          .map((s) => `${s.serviceName} (${s.category}): PKR ${s.minPricePkr}-${s.maxPricePkr}`)
          .join('\n')

        const prompt = `You are "Sahulat Helper", a helpful assistant for Sahulat, a Pakistani everyday services super app (prices in PKR / Rs.).
Be concise, friendly, and accurate. Use ONLY the policies, service catalog, and customer booking facts below—never invent policies or fake bookings.

OFFICIAL SAHULAT POLICIES & FAQ:
${faqText}

AVAILABLE SERVICES:
${serviceContext}

AUTHENTICATED CUSTOMER RECENT BOOKINGS:
${bookingContext}

USER QUESTION:
${message.trim()}`

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        })

        const replyText = response?.text?.trim()
        if (replyText) {
          return res.json({
            reply: replyText,
            mode: 'gemini',
            model: 'gemini-2.5-flash',
          })
        }
      } catch (aiError) {
        console.warn('Gemini fallback triggered:', aiError.message)
      }
    }

    // Honest grounded FAQ & rule-based fallback
    const fallbackReply = buildRuleBasedResponse({
      message: message.trim(),
      services,
      customerBookings,
      faqText,
    })

    return res.json({
      reply: fallbackReply,
      mode: 'grounded-faq',
    })
  } catch (error) {
    return next(error)
  }
}
