import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { FileCheck, UploadCloud, Eye } from 'lucide-react'
import api, { API_BASE_URL } from '../../services/api'
import { StatusBadge } from '../../components/StatusBadge'
import { KARACHI_AREAS, formatDateTime } from '../../utils/constants'

const ProviderDocumentsPage = () => {
  const [provider, setProvider] = useState(null)
  const [docType, setDocType] = useState('cnic_front')
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [bio, setBio] = useState('')
  const [yearsExperience, setYearsExperience] = useState(1)
  const [areasServed, setAreasServed] = useState([])

  const loadProfile = async () => {
    try {
      const { data } = await api.get('/providers/me/profile')
      setProvider(data.provider)
      setBio(data.provider.bio || '')
      setYearsExperience(data.provider.yearsExperience || 1)
      setAreasServed(data.provider.areasServed || [])
    } catch {
      toast.error('Failed to load provider profile')
    }
  }

  useEffect(() => {
    let active = true
    api
      .get('/providers/me/profile')
      .then(({ data }) => {
        if (!active) return
        setProvider(data.provider)
        setBio(data.provider.bio || '')
        setYearsExperience(data.provider.yearsExperience || 1)
        setAreasServed(data.provider.areasServed || [])
      })
      .catch(() => {
        if (active) toast.error('Failed to load provider profile')
      })
    return () => {
      active = false
    }
  }, [])

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!files || files.length === 0) {
      toast.error('Please choose a JPG, PNG, WEBP, or PDF file')
      return
    }
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('docType', docType)
      Array.from(files).forEach((f) => formData.append('documents', f))

      const { data } = await api.post('/providers/me/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      toast.success(data.message)
      setFiles([])
      await loadProfile()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleSaveApplication = async (e) => {
    e.preventDefault()
    try {
      await api.put('/providers/me/application', { bio, yearsExperience, areasServed })
      toast.success('Application details updated')
      await loadProfile()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed')
    }
  }

  const openProtectedDoc = async (docId) => {
    try {
      const token = localStorage.getItem('sahulat_token')
      const res = await fetch(`${API_BASE_URL}/providers/${provider._id}/documents/${docId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Access denied')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch {
      toast.error('Could not open document')
    }
  }

  const toggleArea = (area) => {
    setAreasServed((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area],
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Provider Verification & Documents</h2>
            <p className="text-xs text-slate-500">
              Identity documents are stored privately and viewable only by you and Sahulat Admin.
            </p>
          </div>
          {provider && <StatusBadge status={provider.verificationStatus} />}
        </div>

        <form onSubmit={handleUpload} className="mt-5 grid gap-4 sm:grid-cols-12 items-end">
          <div className="sm:col-span-4">
            <label className="block text-xs font-bold text-slate-700">Document Type</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
            >
              <option value="cnic_front">CNIC Front</option>
              <option value="cnic_back">CNIC Back</option>
              <option value="certificate">Skill Certificate</option>
              <option value="other">Other Supporting Doc</option>
            </select>
          </div>

          <div className="sm:col-span-5">
            <label className="block text-xs font-bold text-slate-700">
              Select File (JPG, PNG, WEBP, PDF max 5MB)
            </label>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              multiple
              onChange={(e) => setFiles(e.target.files)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={uploading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              <UploadCloud className="h-4 w-4" />
              {uploading ? 'Uploading...' : 'Upload Securely'}
            </button>
          </div>
        </form>

        {/* Uploaded Documents List */}
        <div className="mt-6">
          <h3 className="text-sm font-bold text-slate-900">
            Uploaded Documents ({provider?.documents?.length || 0})
          </h3>
          {!provider?.documents?.length ? (
            <p className="mt-2 text-xs text-slate-500">No documents uploaded yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200">
              {provider.documents.map((doc) => (
                <div key={doc._id} className="flex items-center justify-between px-4 py-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <FileCheck className="h-4 w-4 text-emerald-600" />
                    <div>
                      <p className="font-bold text-slate-900">{doc.originalName}</p>
                      <p className="text-[11px] text-slate-500">
                        {doc.docType} • {(doc.size / 1024).toFixed(0)} KB •{' '}
                        {formatDateTime(doc.uploadedAt)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openProtectedDoc(doc._id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" /> View
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Application Info */}
      <form
        onSubmit={handleSaveApplication}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
      >
        <h3 className="text-base font-extrabold text-slate-900">Service Application Details</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-slate-700">Years of Experience</label>
            <input
              type="number"
              min="0"
              value={yearsExperience}
              onChange={(e) => setYearsExperience(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Service Category</label>
            <input
              disabled
              value={`${provider?.serviceName || ''} (${provider?.category || ''})`}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700">Areas Served</label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {KARACHI_AREAS.map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => toggleArea(area)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  areasServed.includes(area)
                    ? 'bg-emerald-700 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {area}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700">Bio</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
        >
          Save Application Details
        </button>
      </form>
    </div>
  )
}

export default ProviderDocumentsPage
