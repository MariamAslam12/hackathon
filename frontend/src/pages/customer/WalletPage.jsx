import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Wallet, Plus, ArrowDownLeft, ArrowUpRight, Info } from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../hooks/useAuth'
import { formatDateTime, formatPkr } from '../../utils/constants'

const TOPUP_PRESETS = [1000, 2500, 5000, 10000]

const WalletPage = () => {
  const { setWalletBalancePkr } = useAuth()
  const [wallet, setWallet] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [customAmount, setCustomAmount] = useState(2000)
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)

  const loadWallet = async () => {
    try {
      const { data } = await api.get('/wallet')
      setWallet(data.wallet)
      setTransactions(data.transactions || [])
      setWalletBalancePkr(data.wallet?.balancePkr ?? 0)
    } catch {
      toast.error('Failed to load wallet')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    api
      .get('/wallet')
      .then(({ data }) => {
        if (!active) return
        setWallet(data.wallet)
        setTransactions(data.transactions || [])
        setWalletBalancePkr(data.wallet?.balancePkr ?? 0)
      })
      .catch(() => {
        if (active) toast.error('Failed to load wallet')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [setWalletBalancePkr])

  const handleAddFunds = async (amount) => {
    setAdding(true)
    const idempotencyKey = `topup-${crypto.randomUUID()}`
    try {
      const { data } = await api.post(
        '/wallet/add-funds',
        { amountPkr: Number(amount), idempotencyKey },
        { headers: { 'Idempotency-Key': idempotencyKey } },
      )
      toast.success(data.message)
      await loadWallet()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add demo funds')
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <div>
          <p className="font-bold">Simulated Sahulat Wallet (Demo Mode)</p>
          <p className="mt-0.5">
            All balances and transactions are simulated for FemHack 2026 testing. No real money or bank gateway is connected.
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-5 rounded-3xl bg-gradient-to-br from-emerald-800 to-teal-900 p-6 text-white shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
              Available Balance
            </span>
            <Wallet className="h-5 w-5 text-emerald-300" />
          </div>
          <p className="mt-3 text-3xl font-extrabold">
            {loading ? '...' : formatPkr(wallet?.balancePkr || 0)}
          </p>
          <p className="mt-2 text-xs text-emerald-100">Currency: Pakistani Rupee (PKR)</p>
        </div>

        <div className="md:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-extrabold text-slate-900">Add Demo Funds</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {TOPUP_PRESETS.map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={adding}
                onClick={() => handleAddFunds(amt)}
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                <Plus className="h-3.5 w-3.5" /> {formatPkr(amt)}
              </button>
            ))}
          </div>

          <div className="mt-4 flex gap-2">
            <input
              type="number"
              min="100"
              max="100000"
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
            <button
              type="button"
              disabled={adding}
              onClick={() => handleAddFunds(customAmount)}
              className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              Add Funds
            </button>
          </div>
        </div>
      </div>

      {/* Transaction History */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-extrabold text-slate-900">Wallet Transaction History</h3>
        {transactions.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500">No wallet transactions yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {transactions.map((tx) => {
              const isCredit = tx.type === 'credit' || tx.type === 'refund'
              return (
                <div key={tx._id} className="flex items-center justify-between py-3.5">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        isCredit ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{tx.description}</p>
                      <p className="text-[11px] text-slate-400">
                        {tx.referenceId} • {formatDateTime(tx.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-sm font-extrabold ${
                        isCredit ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {isCredit ? '+' : '-'}
                      {formatPkr(tx.amountPkr)}
                    </p>
                    <p className="text-[11px] text-slate-400">Bal: {formatPkr(tx.balanceAfterPkr)}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default WalletPage
