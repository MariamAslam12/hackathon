import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import { parse } from 'csv-parse/sync'
import mongoose from 'mongoose'
import connectDB from '../config/db.js'
import User from '../models/User.js'
import Customer from '../models/Customer.js'
import Provider from '../models/Provider.js'
import Service from '../models/Service.js'
import Booking from '../models/Booking.js'
import BookingHistory from '../models/BookingHistory.js'
import Payment from '../models/Payment.js'
import Wallet from '../models/Wallet.js'
import WalletTransaction from '../models/WalletTransaction.js'
import Notification from '../models/Notification.js'
import Review from '../models/Review.js'
import ProviderAvailability from '../models/ProviderAvailability.js'
import Counter from '../models/Counter.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DATA_DIR = path.join(__dirname, 'data')

dotenv.config({ path: path.join(__dirname, '..', '.env') })

const SERVICE_META = {
  S001: {
    description: 'AC gas refilling, split & inverter servicing, cooling diagnostics, and coil deep wash.',
    tags: ['AC Repair', 'Cooling', 'HVAC', 'Home Services'],
    isFeatured: true,
    isPopular: true,
  },
  S002: {
    description: 'Certified electrical wiring, breaker panel repair, UPS installation, and fault tracing.',
    tags: ['Electrical', 'Electrician', 'Wiring', 'Home Services'],
    isFeatured: true,
    isPopular: true,
  },
  S003: {
    description: 'Leak detection, pipe fitting, water motor repair, geyser, and bathroom fixture installation.',
    tags: ['Plumbing', 'Plumber', 'Leak Fix', 'Home Services'],
    isFeatured: true,
    isPopular: true,
  },
  S004: {
    description: 'Complete home deep cleaning, sofa/carpet sanitization, kitchen degreasing, and washroom detailing.',
    tags: ['Home Cleaning', 'Deep Cleaning', 'Sanitization', 'Home Services'],
    isFeatured: true,
    isPopular: true,
  },
  S005: {
    description: 'Door alignment, cabinet repair, custom woodwork, locks, and furniture assembly.',
    tags: ['Carpenter', 'Woodwork', 'Furniture', 'Home Services'],
    isFeatured: false,
    isPopular: false,
  },
  S006: {
    description: 'Odorless termite, cockroach, mosquito, and rodent control safe for families and pets.',
    tags: ['Pest Control', 'Fumigation', 'Home Services'],
    isFeatured: false,
    isPopular: true,
  },
  S007: {
    description: 'Home visit or tele-consultation with PMDC-verified general physicians for family care.',
    tags: ['Healthcare', 'Doctor Appointments', 'GP Consultation', 'Medical'],
    isFeatured: true,
    isPopular: true,
  },
  S008: {
    description: 'Safe doorstep blood sample collection and diagnostic lab tests with digital reports.',
    tags: ['Healthcare', 'Lab Test', 'Diagnostics'],
    isFeatured: false,
    isPopular: true,
  },
  S009: {
    description: 'Licensed physiotherapists for post-surgery recovery, back pain, and sports injury care at home.',
    tags: ['Healthcare', 'Physiotherapy', 'Rehab'],
    isFeatured: false,
    isPopular: false,
  },
  S010: {
    description: 'Routine dental check-ups, scaling, polishing, and oral care consultations.',
    tags: ['Healthcare', 'Doctor Appointments', 'Dental'],
    isFeatured: false,
    isPopular: false,
  },
  S011: {
    description: 'Fast K-Electric electricity bill settlement with instant confirmation and receipt.',
    tags: ['Bills & Top-ups', 'Electricity', 'KE Bill'],
    isFeatured: false,
    isPopular: true,
  },
  S012: {
    description: 'Instant prepaid mobile balance and data bundle top-ups for all Pakistani networks.',
    tags: ['Bills & Top-ups', 'Mobile Top-up', 'Recharge'],
    isFeatured: false,
    isPopular: false,
  },
  S013: {
    description: 'Quick broadband and fiber internet bill payments with zero hassle.',
    tags: ['Bills & Top-ups', 'Internet Bill', 'Fiber'],
    isFeatured: false,
    isPopular: false,
  },
  S014: {
    description: 'SSGC monthly gas bill payment tracked directly inside your Sahulat dashboard.',
    tags: ['Bills & Top-ups', 'Gas Bill', 'SSGC'],
    isFeatured: false,
    isPopular: false,
  },
  S015: {
    description: 'Experienced O/A Level, Matric, and FSc Mathematics tutors for home or online sessions.',
    tags: ['Tutoring', 'Education', 'Math Tutor'],
    isFeatured: true,
    isPopular: true,
  },
  S016: {
    description: 'Qualified male and female Quran teachers for Nazra, Tajweed, and Hifz at home.',
    tags: ['Tutoring', 'Education', 'Quran Tutor'],
    isFeatured: false,
    isPopular: true,
  },
  S017: {
    description: 'Hands-on Python, JavaScript, and web development coaching for students and beginners.',
    tags: ['Tutoring', 'Education', 'Coding Class'],
    isFeatured: true,
    isPopular: false,
  },
}

const readCsv = (filename) => {
  const filePath = path.join(DATA_DIR, filename)
  const raw = fs.readFileSync(filePath, 'utf-8')
  return parse(raw, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  })
}

const insertInChunks = async (Model, docs, chunkSize = 1000) => {
  for (let i = 0; i < docs.length; i += chunkSize) {
    const slice = docs.slice(i, i + chunkSize)
    await Model.insertMany(slice, { ordered: false })
  }
}

const getFutureDateStr = (daysAhead) => {
  const d = new Date()
  d.setDate(d.getDate() + daysAhead)
  return d.toISOString().slice(0, 10)
}

const seedDatabase = async () => {
  const conn = await connectDB()
  if (!conn) {
    console.error('Cannot seed without MONGO_URI.')
    process.exit(1)
  }

  console.log('Clearing existing Sahulat collections...')
  await Promise.all([
    User.deleteMany({}),
    Customer.deleteMany({}),
    Provider.deleteMany({}),
    Service.deleteMany({}),
    Booking.deleteMany({}),
    BookingHistory.collection.drop().catch(() => {}),
    Payment.deleteMany({}),
    Wallet.deleteMany({}),
    WalletTransaction.deleteMany({}),
    Notification.deleteMany({}),
    Review.deleteMany({}),
    ProviderAvailability.deleteMany({}),
    Counter.deleteMany({}),
  ])

  // 1. Seed Services
  console.log('Seeding services...')
  const servicesRows = readCsv('services.csv')
  const serviceDocs = servicesRows.map((row) => {
    const meta = SERVICE_META[row.service_id] || {}
    return {
      externalServiceId: row.service_id,
      category: row.category,
      serviceName: row.service_name,
      description: meta.description || `${row.service_name} by verified Sahulat professionals across Karachi.`,
      minPricePkr: Number(row.min_price_pkr),
      maxPricePkr: Number(row.max_price_pkr),
      tags: meta.tags || [row.category, row.service_name],
      isFeatured: Boolean(meta.isFeatured),
      isPopular: Boolean(meta.isPopular),
      isActive: true,
    }
  })

  // Add requested marketplace categories (Appliance Repair & Beauty Services) cleanly
  serviceDocs.push(
    {
      externalServiceId: 'S018',
      category: 'Appliance Repair',
      serviceName: 'Appliance Repair',
      description: 'Washing machine, refrigerator, microwave, and kitchen appliance repair by trained technicians.',
      minPricePkr: 1200,
      maxPricePkr: 5500,
      tags: ['Appliance Repair', 'Fridge', 'Washing Machine', 'Home Services'],
      isFeatured: true,
      isPopular: true,
      isActive: true,
    },
    {
      externalServiceId: 'S019',
      category: 'Beauty Services',
      serviceName: 'Salon & Beauty at Home',
      description: 'Verified female beauticians for facials, hairstyling, manicure, pedicure, and mehndi at home.',
      minPricePkr: 1500,
      maxPricePkr: 8500,
      tags: ['Beauty Services', 'Salon at Home', 'Female Staff'],
      isFeatured: true,
      isPopular: true,
      isActive: true,
    },
  )

  const insertedServices = await Service.insertMany(serviceDocs)
  const serviceByExtId = new Map(insertedServices.map((s) => [s.externalServiceId, s]))

  // 2. Seed Providers
  console.log('Seeding providers...')
  const providersJson = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'providers.json'), 'utf-8'))
  const providerDocs = providersJson.map((p) => {
    const svc = serviceByExtId.get(p.service_id)
    const isVerified = Boolean(p.verified)
    return {
      externalProviderId: p.provider_id,
      fullName: p.provider_name,
      service: svc?._id,
      externalServiceId: p.service_id,
      category: p.category,
      serviceName: p.service_name,
      areasServed: String(p.areas_served || '')
        .split(';')
        .map((a) => a.trim())
        .filter(Boolean),
      ratingAvg: Number(p.rating_avg) || 4.0,
      totalReviews: 12,
      yearsExperience: Number(p.years_experience) || 1,
      verificationStatus: isVerified ? 'Verified' : 'Pending',
      verified: isVerified,
      bio: `Experienced ${p.service_name} specialist serving ${String(p.areas_served || 'Karachi').replace(/;/g, ', ')}.`,
      isAvailable: true,
      joinedDate: p.joined_date ? new Date(p.joined_date) : new Date(),
      isSeeded: true,
    }
  })

  // Add 1 verified provider each for S018 & S019 so customers can book them right away
  const svc18 = serviceByExtId.get('S018')
  const svc19 = serviceByExtId.get('S019')
  providerDocs.push(
    {
      externalProviderId: 'P0181',
      fullName: 'Kamran Siddiqui',
      gender: 'M',
      service: svc18._id,
      externalServiceId: 'S018',
      category: svc18.category,
      serviceName: svc18.serviceName,
      areasServed: ['DHA', 'Clifton', 'PECHS', 'Gulshan-e-Iqbal'],
      ratingAvg: 4.8,
      totalReviews: 19,
      yearsExperience: 9,
      verificationStatus: 'Verified',
      verified: true,
      bio: 'Certified inverter refrigerator & automatic washing machine technician.',
      isAvailable: true,
      isSeeded: true,
    },
    {
      externalProviderId: 'P0182',
      fullName: 'Hira Farooq',
      gender: 'F',
      service: svc19._id,
      externalServiceId: 'S019',
      category: svc19.category,
      serviceName: svc19.serviceName,
      areasServed: ['DHA', 'Clifton', 'Gulshan-e-Iqbal', 'North Nazimabad'],
      ratingAvg: 4.9,
      totalReviews: 27,
      yearsExperience: 6,
      verificationStatus: 'Verified',
      verified: true,
      bio: 'Senior salon & skincare specialist offering hygienic home beauty services.',
      isAvailable: true,
      isSeeded: true,
    },
  )

  const insertedProviders = await Provider.insertMany(providerDocs)
  const providerByExtId = new Map(insertedProviders.map((p) => [p.externalProviderId, p]))

  // 3. Seed Customers
  console.log('Seeding customers...')
  const customersRows = readCsv('customers.csv')
  const customerDocs = customersRows.map((c) => ({
    externalCustomerId: c.customer_id,
    fullName: c.full_name,
    gender: ['M', 'F'].includes(c.gender) ? c.gender : 'Other',
    email: c.email.toLowerCase(),
    phone: c.phone,
    area: c.area,
    city: c.city || 'Karachi',
    preferredLanguage: c.preferred_language || 'English',
    signupDate: c.signup_date ? new Date(c.signup_date) : new Date(),
    isSeeded: true,
  }))
  await insertInChunks(Customer, customerDocs, 1000)
  const allCustomers = await Customer.find({}, '_id externalCustomerId').lean()
  const customerByExtId = new Map(allCustomers.map((c) => [c.externalCustomerId, c]))

  // 4. Create Demo User Accounts (Customer, Verified Provider, Pending Provider, Admin)
  console.log('Creating demo user accounts...')
  const demoCustomerUser = await User.create({
    name: 'Areeba Memon',
    email: 'customer@sahulat.pk',
    password: 'Customer@123',
    role: 'customer',
    phone: '0348-2721960',
    area: 'North Nazimabad',
    city: 'Karachi',
    preferredLanguage: 'en',
  })

  const demoCustomerDoc = await Customer.findOneAndUpdate(
    { externalCustomerId: 'C00001' },
    {
      user: demoCustomerUser._id,
      email: 'customer@sahulat.pk',
      address: 'House B-42, Block H, North Nazimabad, Karachi',
    },
    { returnDocument: 'after' },
  )

  const demoWallet = await Wallet.create({
    user: demoCustomerUser._id,
    balancePkr: 15000,
    currency: 'PKR',
    isSimulated: true,
  })

  await WalletTransaction.create({
    wallet: demoWallet._id,
    user: demoCustomerUser._id,
    type: 'credit',
    amountPkr: 15000,
    balanceAfterPkr: 15000,
    description: 'Initial Sahulat Demo Wallet Balance',
    referenceId: 'DEMO-INIT-001',
    idempotencyKey: 'seed-demo-wallet-init',
    isSimulated: true,
  })

  // Verified Provider Demo User -> P0001 (Mahnoor Javed - Deep Cleaning)
  const demoProviderUser = await User.create({
    name: 'Mahnoor Javed',
    email: 'provider@sahulat.pk',
    password: 'Provider@123',
    role: 'provider',
    phone: '0300-8812345',
    area: 'PECHS',
    city: 'Karachi',
    preferredLanguage: 'en',
  })

  const demoProviderDoc = await Provider.findOneAndUpdate(
    { externalProviderId: 'P0001' },
    { user: demoProviderUser._id },
    { returnDocument: 'after' },
  )

  // Pending Provider Demo User -> P0008 (Sana Raza - Pending verification)
  const pendingProviderUser = await User.create({
    name: 'Sana Raza',
    email: 'pending.provider@sahulat.pk',
    password: 'Provider@123',
    role: 'provider',
    phone: '0321-5544332',
    area: 'Gulistan-e-Johar',
    city: 'Karachi',
    preferredLanguage: 'en',
  })

  await Provider.findOneAndUpdate(
    { externalProviderId: 'P0008' },
    { user: pendingProviderUser._id },
    { returnDocument: 'after' },
  )

  // Admin Demo User
  const adminUser = await User.create({
    name: 'Sahulat Admin',
    email: 'admin@sahulat.pk',
    password: 'Admin@123',
    role: 'admin',
    phone: '0311-0002026',
    area: 'Clifton',
    city: 'Karachi',
    preferredLanguage: 'en',
  })

  // 5. Seed Bookings from clean/bookings.csv
  console.log('Seeding bookings from clean/bookings.csv...')
  const bookingsRows = readCsv('bookings.csv')
  const bookingDocs = []
  for (const row of bookingsRows) {
    const cust = customerByExtId.get(row.customer_id)
    const prov = providerByExtId.get(row.provider_id)
    const svc = serviceByExtId.get(row.service_id)
    if (!cust || !prov || !svc) continue

    const mappedStatus = row.status === 'Pending' ? 'Requested' : row.status
    bookingDocs.push({
      trackingNumber: row.booking_id,
      externalBookingId: row.booking_id,
      customer: cust._id,
      customerUser: cust.externalCustomerId === 'C00001' ? demoCustomerUser._id : undefined,
      provider: prov._id,
      providerUser: prov.externalProviderId === 'P0001' ? demoProviderUser._id : undefined,
      service: svc._id,
      area: row.area,
      city: 'Karachi',
      address: `${row.area}, Karachi`,
      problemDescription: `${svc.serviceName} request in ${row.area}`,
      scheduledDate: row.scheduled_for,
      scheduledTime: '11:00',
      scheduledFor: row.scheduled_for ? new Date(row.scheduled_for) : new Date(),
      status: mappedStatus,
      quotedPricePkr: Number(row.quoted_price_pkr) || svc.minPricePkr,
      paymentMethod: 'Sahulat Wallet',
      paymentStatus: mappedStatus === 'Completed' ? 'Successful' : 'Pending',
      channel: ['Web', 'App', 'AI Assistant'].includes(row.channel) ? row.channel : 'App',
      bookedAt: row.booked_at ? new Date(row.booked_at) : new Date(),
      isSeeded: true,
    })
  }
  await insertInChunks(Booking, bookingDocs, 1000)

  const seededBookings = await Booking.find({}, '_id externalBookingId customer provider service quotedPricePkr').lean()
  const bookingByExtId = new Map(seededBookings.map((b) => [b.externalBookingId, b]))

  // 6. Seed Payments from clean/payments.csv
  console.log('Seeding payments from clean/payments.csv...')
  const paymentsRows = readCsv('payments.csv')
  const paymentDocs = []
  for (const row of paymentsRows) {
    const b = bookingByExtId.get(row.booking_id)
    if (!b) continue
    paymentDocs.push({
      transactionId: row.payment_id,
      externalPaymentId: row.payment_id,
      booking: b._id,
      customer: b.customer,
      amountPkr: Number(row.amount_pkr) || b.quotedPricePkr,
      method: row.method,
      status: 'Successful',
      isSimulated: true,
      isFlaggedFraud: row.is_flagged_fraud === '1' || row.is_flagged_fraud === 'true',
      paidAt: row.paid_at ? new Date(row.paid_at) : new Date(),
      isSeeded: true,
    })
  }
  await insertInChunks(Payment, paymentDocs, 1000)

  // 7. Seed Reviews from clean/reviews.csv
  console.log('Seeding reviews from clean/reviews.csv...')
  const reviewsRows = readCsv('reviews.csv')
  const reviewDocs = []
  const seenReviewBooking = new Set()
  for (const row of reviewsRows) {
    const b = bookingByExtId.get(row.booking_id)
    if (!b || seenReviewBooking.has(String(b._id))) continue
    seenReviewBooking.add(String(b._id))
    reviewDocs.push({
      externalReviewId: row.review_id,
      booking: b._id,
      customer: b.customer,
      provider: b.provider,
      service: b.service,
      rating: Math.min(5, Math.max(1, Number(row.rating) || 4)),
      comment: row.comment || '',
      reviewedAt: row.reviewed_at ? new Date(row.reviewed_at) : new Date(),
    })
  }
  await insertInChunks(Review, reviewDocs, 1000)

  // 8. Seed Provider Availability (from CSV + upcoming 7 days for demo provider)
  console.log('Seeding provider availability...')
  const availRows = readCsv('provider_availability.csv')
  const availDocs = []
  const seenSlots = new Set()
  for (const row of availRows) {
    const prov = providerByExtId.get(row.provider_id)
    if (!prov) continue
    const key = `${prov._id}_${row.date}_${row.slot}`
    if (seenSlots.has(key)) continue
    seenSlots.add(key)
    availDocs.push({
      provider: prov._id,
      externalProviderId: row.provider_id,
      date: row.date,
      slot: row.slot,
      isBooked: false,
    })
  }

  // Ensure demo verified provider P0001 + top verified providers have upcoming slots
  const upcomingSlots = ['09:00', '11:00', '13:00', '15:00', '17:00']
  for (let day = 0; day <= 6; day += 1) {
    const dateStr = getFutureDateStr(day)
    for (const slot of upcomingSlots) {
      const key = `${demoProviderDoc._id}_${dateStr}_${slot}`
      if (!seenSlots.has(key)) {
        seenSlots.add(key)
        availDocs.push({
          provider: demoProviderDoc._id,
          externalProviderId: demoProviderDoc.externalProviderId,
          date: dateStr,
          slot,
          isBooked: false,
        })
      }
    }
  }
  await insertInChunks(ProviderAvailability, availDocs, 1000)

  // 9. Create interactive demo bookings (SH-2026-0001 & SH-2026-0002) with immutable history & notifications
  console.log('Creating demo live bookings with tracking numbers...')
  const deepCleanSvc = serviceByExtId.get('S004')
  const acRepairSvc = serviceByExtId.get('S001')
  const acProvider = insertedProviders.find((p) => p.externalServiceId === 'S001' && p.verified) || demoProviderDoc

  const demoBooking1 = await Booking.create({
    trackingNumber: 'SH-2026-0001',
    customer: demoCustomerDoc._id,
    customerUser: demoCustomerUser._id,
    provider: demoProviderDoc._id,
    providerUser: demoProviderUser._id,
    service: deepCleanSvc._id,
    area: 'North Nazimabad',
    city: 'Karachi',
    address: 'House B-42, Block H, North Nazimabad, Karachi',
    problemDescription: '3-bedroom apartment deep cleaning and sofa sanitization.',
    scheduledDate: getFutureDateStr(1),
    scheduledTime: '11:00',
    scheduledFor: new Date(getFutureDateStr(1)),
    status: 'Accepted',
    quotedPricePkr: 4500,
    paymentMethod: 'Sahulat Wallet',
    paymentStatus: 'Pending',
    channel: 'Web',
    isSeeded: false,
  })

  await BookingHistory.insertMany([
    {
      booking: demoBooking1._id,
      trackingNumber: demoBooking1.trackingNumber,
      previousStatus: null,
      newStatus: 'Requested',
      changedBy: demoCustomerUser._id,
      changedByRole: 'customer',
      note: 'Booking created by customer.',
    },
    {
      booking: demoBooking1._id,
      trackingNumber: demoBooking1.trackingNumber,
      previousStatus: 'Requested',
      newStatus: 'Accepted',
      changedBy: demoProviderUser._id,
      changedByRole: 'provider',
      note: 'Provider accepted the job request.',
    },
  ])

  const demoBooking2 = await Booking.create({
    trackingNumber: 'SH-2026-0002',
    customer: demoCustomerDoc._id,
    customerUser: demoCustomerUser._id,
    provider: acProvider._id,
    service: acRepairSvc._id,
    area: 'North Nazimabad',
    city: 'Karachi',
    address: 'House B-42, Block H, North Nazimabad, Karachi',
    problemDescription: 'Split AC not cooling, needs gas pressure check and service.',
    scheduledDate: getFutureDateStr(2),
    scheduledTime: '15:00',
    scheduledFor: new Date(getFutureDateStr(2)),
    status: 'Requested',
    quotedPricePkr: 3500,
    paymentMethod: 'Sahulat Wallet',
    paymentStatus: 'Pending',
    channel: 'Web',
    isSeeded: false,
  })

  await BookingHistory.create({
    booking: demoBooking2._id,
    trackingNumber: demoBooking2.trackingNumber,
    previousStatus: null,
    newStatus: 'Requested',
    changedBy: demoCustomerUser._id,
    changedByRole: 'customer',
    note: 'Booking created by customer.',
  })

  // Create a 3rd incoming job specifically for the demo provider so they can test Accept/Reject immediately
  const demoBooking3 = await Booking.create({
    trackingNumber: 'SH-2026-0003',
    customer: demoCustomerDoc._id,
    customerUser: demoCustomerUser._id,
    provider: demoProviderDoc._id,
    providerUser: demoProviderUser._id,
    service: deepCleanSvc._id,
    area: 'PECHS',
    city: 'Karachi',
    address: 'Flat 402, Block 6, PECHS, Karachi',
    problemDescription: 'Kitchen deep degreasing and post-renovation floor wash.',
    scheduledDate: getFutureDateStr(3),
    scheduledTime: '13:00',
    scheduledFor: new Date(getFutureDateStr(3)),
    status: 'Requested',
    quotedPricePkr: 5200,
    paymentMethod: 'Sahulat Wallet',
    paymentStatus: 'Pending',
    channel: 'Web',
    isSeeded: false,
  })

  await BookingHistory.create({
    booking: demoBooking3._id,
    trackingNumber: demoBooking3.trackingNumber,
    previousStatus: null,
    newStatus: 'Requested',
    changedBy: demoCustomerUser._id,
    changedByRole: 'customer',
    note: 'Booking created by customer.',
  })

  // Seed Notifications
  await Notification.insertMany([
    {
      recipient: demoCustomerUser._id,
      role: 'customer',
      title: 'Booking Accepted',
      message: 'Mahnoor Javed accepted your booking SH-2026-0001 for Deep Cleaning.',
      type: 'booking_status',
      booking: demoBooking1._id,
      trackingNumber: 'SH-2026-0001',
      isRead: false,
    },
    {
      recipient: demoProviderUser._id,
      role: 'provider',
      title: 'New Booking Request',
      message: 'You have a new Deep Cleaning request (SH-2026-0003) in PECHS for Rs. 5,200.',
      type: 'booking_created',
      booking: demoBooking3._id,
      trackingNumber: 'SH-2026-0003',
      isRead: false,
    },
    {
      recipient: adminUser._id,
      role: 'admin',
      title: 'Provider Verification Pending',
      message: 'Sana Raza and other providers are awaiting verification review.',
      type: 'verification',
      isRead: false,
    },
  ])

  const currentYear = new Date().getFullYear()
  await Counter.insertMany([
    { _id: `booking_${currentYear}`, seq: 3 },
    { _id: `payment_${currentYear}`, seq: 0 },
  ])

  console.log('Seed completed successfully!')
  console.log(`Services: ${insertedServices.length}`)
  console.log(`Providers: ${insertedProviders.length}`)
  console.log(`Customers: ${customerDocs.length}`)
  console.log(`Bookings: ${bookingDocs.length + 3}`)
  console.log(`Payments: ${paymentDocs.length}`)
  console.log(`Reviews: ${reviewDocs.length}`)
  console.log(`Availability Slots: ${availDocs.length}`)

  await mongoose.connection.close()
  process.exit(0)
}

seedDatabase().catch((err) => {
  console.error('Seed error:', err)
  process.exit(1)
})
