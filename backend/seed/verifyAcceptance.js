import assert from 'assert'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import { io as ioClient } from 'socket.io-client'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
dotenv.config({ path: path.join(__dirname, '..', '.env') })

const BASE = `http://127.0.0.1:${process.env.PORT || 5000}/api`
const SOCKET_BASE = `http://127.0.0.1:${process.env.PORT || 5000}`

const req = async (urlPath, { method = 'GET', token, body, headers = {} } = {}) => {
  const res = await fetch(`${BASE}${urlPath}`, {
    method,
    headers: {
      ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  })
  const text = await res.text()
  let data = null
  try {
    data = JSON.parse(text)
  } catch {
    data = text
  }
  return { status: res.status, data }
}

const runTests = async () => {
  console.log('--- Sahulat End-to-End Acceptance Verification ---')

  // 1. Health
  const health = await req('/health')
  assert.strictEqual(health.status, 200, 'Health endpoint should return 200')
  console.log('[PASS] 1. Health endpoint')

  // 2. Unauthorized access check
  const unauth = await req('/bookings')
  assert.strictEqual(unauth.status, 401, 'Protected route must reject unauthenticated user')
  console.log('[PASS] 2. Protected route rejects unauthenticated access (401)')

  // 3. Admin login + invite code rejection test
  const badAdmin = await req('/auth/register-admin', {
    method: 'POST',
    body: {
      name: 'Fake Admin',
      email: `fake${Date.now()}@sahulat.pk`,
      password: 'Password123',
      inviteCode: 'WRONG-CODE',
    },
  })
  assert.strictEqual(badAdmin.status, 403, 'Wrong admin invite code must return 403')
  console.log('[PASS] 3. Admin invite code enforced (403 on wrong code)')

  const adminLogin = await req('/auth/login', {
    method: 'POST',
    body: { email: 'admin@sahulat.pk', password: 'Admin@123' },
  })
  assert.strictEqual(adminLogin.status, 200)
  const adminToken = adminLogin.data.token

  // 4. Customer registration & login
  const custEmail = `testcust_${Date.now()}@sahulat.pk`
  const regCust = await req('/auth/register', {
    method: 'POST',
    body: {
      name: 'Test Customer',
      email: custEmail,
      password: 'Password123',
      area: 'PECHS',
      role: 'admin', // Must be ignored by backend!
    },
  })
  assert.strictEqual(regCust.status, 201)
  assert.strictEqual(regCust.data.user.role, 'customer', 'Backend must ignore client-supplied role')
  const custToken = regCust.data.token
  console.log('[PASS] 4. Customer registration ignores spoofed role & returns JWT')

  // 5. Provider registration + document upload + Admin verify
  const provEmail = `testprov_${Date.now()}@sahulat.pk`
  const regProv = await req('/auth/register-provider', {
    method: 'POST',
    body: {
      name: 'Test Provider',
      email: provEmail,
      password: 'Password123',
      serviceId: 'S004',
      areasServed: ['PECHS', 'DHA'],
      yearsExperience: 4,
    },
  })
  assert.strictEqual(regProv.status, 201)
  assert.strictEqual(regProv.data.profile.verified, false, 'New provider must NOT be verified')
  const provToken = regProv.data.token
  const provId = regProv.data.profile._id

  // Upload a valid PNG buffer via FormData
  const form = new FormData()
  form.append('docType', 'cnic_front')
  const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  form.append('documents', new Blob([pngBytes], { type: 'image/png' }), 'cnic-test.png')
  const uploadRes = await req('/providers/me/documents', {
    method: 'POST',
    token: provToken,
    body: form,
  })
  assert.strictEqual(uploadRes.status, 201, 'Document upload must succeed')
  const uploadedDocId = uploadRes.data.documents[0]._id

  // Customer must be blocked from viewing provider's private document
  const forbiddenDoc = await req(`/providers/${provId}/documents/${uploadedDocId}`, {
    token: custToken,
  })
  assert.strictEqual(forbiddenDoc.status, 403, 'Customer must get 403 on provider identity doc')

  // Admin approves provider
  const approveRes = await req(`/admin/providers/${provId}/verify`, {
    method: 'PATCH',
    token: adminToken,
    body: { action: 'approve' },
  })
  assert.strictEqual(approveRes.status, 200)
  assert.strictEqual(approveRes.data.provider.verified, true)
  console.log('[PASS] 5. Provider doc upload, private doc 403 check, and Admin approval')

  // 6. Connect Provider Socket.IO and verify real-time notification on new booking
  const provSocket = ioClient(SOCKET_BASE, { auth: { token: provToken } })
  await new Promise((resolve, reject) => {
    provSocket.on('connect', resolve)
    provSocket.on('connect_error', reject)
    setTimeout(() => reject(new Error('Socket connect timeout')), 5000)
  })

  const notifPromise = new Promise((resolve, reject) => {
    provSocket.once('notification:new', resolve)
    setTimeout(() => reject(new Error('Did not receive real-time booking notification')), 5000)
  })

  // Customer creates booking
  const createBook = await req('/bookings', {
    method: 'POST',
    token: custToken,
    body: {
      serviceId: 'S004',
      providerId: provId,
      scheduledDate: '2026-12-12',
      scheduledTime: '11:00',
      area: 'PECHS',
      address: 'House 55, PECHS, Karachi',
      problemDescription: 'Acceptance test deep cleaning',
      paymentMethod: 'Sahulat Wallet',
    },
  })
  assert.strictEqual(createBook.status, 201)
  const bookingId = createBook.data.booking._id
  assert.match(createBook.data.booking.trackingNumber, /^SH-2026-\d{4}$/)

  const receivedNotif = await notifPromise
  assert.strictEqual(receivedNotif.type, 'booking_created')
  provSocket.disconnect()
  console.log(`[PASS] 6. Booking ${createBook.data.booking.trackingNumber} created + live Socket.IO notification delivered`)

  // 7. Provider accepts booking + verify immutable BookingHistory
  const acceptRes = await req(`/bookings/${bookingId}/status`, {
    method: 'PATCH',
    token: provToken,
    body: { status: 'Accepted', note: 'Provider accepted test booking' },
  })
  assert.strictEqual(acceptRes.status, 200)
  assert.strictEqual(acceptRes.data.history.length, 2)
  console.log('[PASS] 7. Provider accepted booking & immutable BookingHistory recorded (2 entries)')

  // 8. Ownership check: Demo customer cannot view Test Customer's booking
  const demoCustLogin = await req('/auth/login', {
    method: 'POST',
    body: { email: 'customer@sahulat.pk', password: 'Customer@123' },
  })
  const otherCustToken = demoCustLogin.data.token
  const forbiddenBook = await req(`/bookings/${bookingId}`, { token: otherCustToken })
  assert.strictEqual(forbiddenBook.status, 403, 'Other customer must receive 403 on private booking')
  console.log('[PASS] 8. Booking ownership isolation enforced (403)')

  // 9. Wallet top-up + Idempotent Payment (retry must NOT charge twice!)
  const addFunds = await req('/wallet/add-funds', {
    method: 'POST',
    token: custToken,
    headers: { 'Idempotency-Key': `topup-${Date.now()}` },
    body: { amountPkr: 10000 },
  })
  assert.strictEqual(addFunds.status, 201)

  const payKey = `idem-pay-${Date.now()}`
  const pay1 = await req('/payments/pay', {
    method: 'POST',
    token: custToken,
    headers: { 'Idempotency-Key': payKey },
    body: { bookingId, paymentMethod: 'Sahulat Wallet', idempotencyKey: payKey },
  })
  assert.strictEqual(pay1.status, 201)
  const balAfter1 = pay1.data.walletBalancePkr

  const pay2 = await req('/payments/pay', {
    method: 'POST',
    token: custToken,
    headers: { 'Idempotency-Key': payKey },
    body: { bookingId, paymentMethod: 'Sahulat Wallet', idempotencyKey: payKey },
  })
  assert.strictEqual(pay2.status, 200)
  assert.strictEqual(pay2.data.idempotentReplay, true)
  assert.strictEqual(pay2.data.walletBalancePkr, balAfter1, 'Retry must not deduct twice!')

  const receiptRes = await req(`/payments/receipt/${bookingId}`, { token: custToken })
  assert.strictEqual(receiptRes.status, 200)
  assert.strictEqual(receiptRes.data.receipt.transactionId, pay1.data.payment.transactionId)
  console.log('[PASS] 9. Wallet payment, idempotency replay check, and booking receipt verified')

  // 10. Notifications mark-as-read & Admin Analytics & Sahulat Helper
  const provNotifs = await req('/notifications', { token: provToken })
  assert.strictEqual(provNotifs.status, 200)
  assert(provNotifs.data.unreadCount >= 1)
  await req('/notifications/read-all', { method: 'PATCH', token: provToken })
  const provNotifsAfter = await req('/notifications', { token: provToken })
  assert.strictEqual(provNotifsAfter.data.unreadCount, 0)

  const analytics = await req('/admin/analytics', { token: adminToken })
  assert.strictEqual(analytics.status, 200)
  assert(analytics.data.overview.totalBookings > 8000)

  const customerAnalyticsBlocked = await req('/admin/analytics', { token: custToken })
  assert.strictEqual(customerAnalyticsBlocked.status, 403, 'Customer must get 403 on admin analytics')

  const helperRes = await req('/assistant/chat', {
    method: 'POST',
    token: custToken,
    body: { message: 'What is the cancellation policy?' },
  })
  assert.strictEqual(helperRes.status, 200)
  assert(helperRes.data.reply.length > 20)
  console.log('[PASS] 10. Notifications mark-read, Admin analytics + RBAC 403, and Sahulat Helper verified')

  console.log('ALL ACCEPTANCE CHECKS PASSED SUCCESSFULLY!')
  process.exit(0)
}

runTests().catch((err) => {
  console.error('ACCEPTANCE TEST FAILED:', err)
  process.exit(1)
})
