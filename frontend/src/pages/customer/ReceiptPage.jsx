import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { Printer, ArrowLeft, ShieldCheck } from 'lucide-react'
import api from '../../services/api'
import { formatDateTime, formatPkr } from '../../utils/constants'
import { StatusBadge } from '../../components/StatusBadge'

const ReceiptPage = () => {
  const { bookingId } = useParams()
  const [receipt, setReceipt] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get(`/payments/receipt/${bookingId}`)
      .then(({ data }) => setReceipt(data.receipt))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [bookingId])

  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />

  if (!receipt) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm font-bold text-slate-800">Receipt not found for this booking.</p>
        <Link to={`/customer/bookings/${bookingId}`} className="mt-3 inline-block text-xs font-bold text-emerald-700">
          Back to Booking
        </Link>
      </div>
    )
  }

  const qrPayload = JSON.stringify({
    tx: receipt.transactionId,
    tracking: receipt.trackingNumber,
    amountPkr: receipt.amountPkr,
    status: receipt.status,
  })

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between no-print">
        <Link
          to={`/customer/bookings/${bookingId}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-emerald-700"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Booking
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
        >
          <Printer className="h-4 w-4" /> Print / Save PDF
        </button>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-start justify-between border-b border-slate-100 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 font-extrabold text-white">
                S
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Sahulat Payment Receipt</h2>
                <p className="text-[11px] font-semibold text-amber-700">
                  Simulated Payment — Demo Receipt
                </p>
              </div>
            </div>
          </div>
          <StatusBadge status={receipt.status} />
        </div>

        <div className="mt-6 grid gap-4 text-xs sm:grid-cols-2">
          <div>
            <span className="text-slate-500 block">Transaction ID</span>
            <span className="font-mono text-sm font-bold text-slate-900">{receipt.transactionId}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Booking Tracking #</span>
            <span className="text-sm font-bold text-emerald-700">{receipt.trackingNumber}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Service</span>
            <span className="font-bold text-slate-900">
              {receipt.service?.serviceName} ({receipt.service?.category})
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Provider</span>
            <span className="font-bold text-slate-900">{receipt.provider?.fullName}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Customer & Area</span>
            <span className="font-bold text-slate-900">
              {receipt.customer?.fullName} ({receipt.area})
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Payment Method</span>
            <span className="font-bold text-slate-900">{receipt.method}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Paid At</span>
            <span className="font-bold text-slate-900">{formatDateTime(receipt.paidAt)}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Total Amount Paid</span>
            <span className="text-xl font-extrabold text-emerald-700">
              {formatPkr(receipt.amountPkr)}
            </span>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between rounded-2xl bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0" />
            <span>Verified Sahulat digital receipt. Scan QR to inspect transaction metadata.</span>
          </div>
          <QRCodeSVG value={qrPayload} size={72} />
        </div>
      </div>
    </div>
  )
}

export default ReceiptPage
