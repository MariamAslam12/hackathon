import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import api from '../../services/api'
import { KARACHI_AREAS } from '../../utils/constants'

const AdminCustomersPage = () => {
  const [customers, setCustomers] = useState([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [area, setArea] = useState('All')

  useEffect(() => {
    const params = new URLSearchParams({ limit: 40 })
    if (area !== 'All') params.set('area', area)
    if (search.trim()) params.set('search', search.trim())
    api
      .get(`/admin/customers?${params.toString()}`)
      .then(({ data }) => {
        setCustomers(data.customers || [])
        setTotal(data.total || 0)
      })
      .catch(() => {})
  }, [search, area])

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Customers ({total.toLocaleString()})</h2>
          <p className="text-xs text-slate-500">Registered and seeded Karachi customer directory</p>
        </div>

        <div className="flex gap-2">
          <select
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="All">All Areas</option>
            {KARACHI_AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email..."
              className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs"
            />
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="pb-2.5 font-semibold">ID</th>
              <th className="pb-2.5 font-semibold">Name</th>
              <th className="pb-2.5 font-semibold">Email</th>
              <th className="pb-2.5 font-semibold">Phone</th>
              <th className="pb-2.5 font-semibold">Area</th>
              <th className="pb-2.5 font-semibold">Language</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((c) => (
              <tr key={c._id}>
                <td className="py-3 font-mono text-emerald-700">{c.externalCustomerId || 'LIVE'}</td>
                <td className="py-3 font-bold text-slate-900">{c.fullName}</td>
                <td className="py-3 text-slate-600">{c.email}</td>
                <td className="py-3 text-slate-600">{c.phone}</td>
                <td className="py-3">{c.area}</td>
                <td className="py-3">{c.preferredLanguage}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default AdminCustomersPage
