import { useState, useEffect } from 'react'
import { API_BASE_URL } from '../config'
import {
  AlertTriangle, CheckCircle, Image as ImageIcon, Send, Shield,
  AlertCircle, Gavel, MessageSquare, ChevronDown, X, Loader2, Scale
} from 'lucide-react'

const VERDICT_CONFIG = {
  'Refund': {
    label: 'Full Refund Recommended',
    color: 'bg-rose-50 border-rose-200 text-rose-900',
    badge: 'bg-rose-600 text-white',
    icon: AlertCircle,
    desc: 'Significant discrepancy or undisclosed damage found compared to the verified listing.'
  },
  'Partial Refund': {
    label: 'Partial Refund Recommended',
    color: 'bg-amber-50 border-amber-200 text-amber-900',
    badge: 'bg-amber-500 text-white',
    icon: AlertTriangle,
    desc: 'Minor discrepancies detected between the original verified photos and received item.'
  },
  'Return & Replace': {
    label: 'Return & Replace Recommended',
    color: 'bg-rose-50 border-rose-200 text-rose-900',
    badge: 'bg-rose-600 text-white',
    icon: AlertCircle,
    desc: 'Significant undisclosed damage or mismatch detected. Return and replacement advised.'
  },
  'No Action': {
    label: 'No Action — Matches Listing',
    color: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    badge: 'bg-emerald-600 text-white',
    icon: CheckCircle,
    desc: 'The received item matches the original verified listing condition.'
  },
  'Request More Evidence': {
    label: 'More Evidence Requested',
    color: 'bg-slate-100 border-slate-200 text-slate-900',
    badge: 'bg-slate-700 text-white',
    icon: Scale,
    desc: 'Visual comparison is inconclusive. Additional photos or angle details are needed.'
  },
}

export default function DisputeCenter() {
  const [listings, setListings] = useState([])
  const [selectedListingId, setSelectedListingId] = useState(null)
  const [selectedListing, setSelectedListing] = useState(null)
  const [receivedImage, setReceivedImage] = useState(null)
  const [receivedPreview, setReceivedPreview] = useState(null)
  const [buyerClaim, setBuyerClaim] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [disputeResult, setDisputeResult] = useState(null)

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/listings`)
      .then(r => r.json())
      .then(data => {
        const list = data.listings || []
        setListings(list)
        if (list.length > 0) {
          setSelectedListingId(list[list.length - 1].listing_id)
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedListingId) return
    fetch(`${API_BASE_URL}/api/listings/` + selectedListingId)
      .then(r => r.json())
      .then(data => setSelectedListing(data))
      .catch(console.error)
  }, [selectedListingId])

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file && file.type.startsWith('image/')) {
      setReceivedImage(file)
      setReceivedPreview(URL.createObjectURL(file))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    if (!selectedListingId) {
      setError('Please select a listing')
      return
    }
    if (!receivedImage) {
      setError('Please upload a photo of the received item')
      return
    }
    if (!buyerClaim.trim()) {
      setError('Please describe your dispute claim')
      return
    }

    setSubmitting(true)
    setDisputeResult(null)

    const fd = new FormData()
    fd.append('listing_id', selectedListingId)
    fd.append('received_image', receivedImage)
    fd.append('buyer_claim', buyerClaim)

    try {
      const resp = await fetch(`${API_BASE_URL}/api/dispute`, {
        method: 'POST',
        body: fd
      })
      const data = await resp.json()
      if (!resp.ok) throw new Error(data.detail || 'Dispute filing failed')

      setDisputeResult(data.dispute)
      window.dispatchEvent(new CustomEvent('app-toast', {
        detail: { message: 'Evidence verdict generated', type: 'success' }
      }))
    } catch (err) {
      setError(err.message)
      window.dispatchEvent(new CustomEvent('app-toast', {
        detail: { message: err.message, type: 'error' }
      }))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="skeleton h-6 w-1/3 rounded mb-4" />
          <div className="skeleton h-48 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  if (!selectedListingId) {
    return (
      <div className="bg-white border border-slate-200/80 shadow-sm rounded-2xl text-center py-16 px-6 max-w-xl mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
          <Shield className="w-8 h-8 text-slate-400" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">No Listings Available</h2>
        <p className="text-sm text-slate-500 mb-6">
          Create and verify a listing in the Seller Verification Studio first.
        </p>
        <button
          onClick={() => window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'seller' }))}
          className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors cursor-pointer"
        >
          Go to Seller Upload
        </button>
      </div>
    )
  }

  const primaryImageUrl =
    selectedListing?.primary_image_url ||
    selectedListing?.image_urls?.front ||
    selectedListing?.image_urls?.back ||
    selectedListing?.image_urls?.sides_ports ||
    null
  const originalImageUrl = primaryImageUrl ? API_BASE_URL + primaryImageUrl : null
  const verdict = disputeResult
    ? (VERDICT_CONFIG[disputeResult.recommended_action] || VERDICT_CONFIG['Request More Evidence'])
    : VERDICT_CONFIG['Request More Evidence']
  const VerdictIcon = verdict.icon

  const originalDefects = selectedListing?.inspection?.defects_detected || []
  const discrepancyItems = [
    {
      label: 'Original Listing Condition',
      value: selectedListing?.inspection?.severity || 'Unknown',
      status: 'neutral'
    },
    {
      label: 'Disclosed Defects',
      value: originalDefects.length > 0 ? originalDefects.join(', ') : 'None disclosed',
      status: 'neutral'
    },
    {
      label: 'New Damage Detected',
      value: disputeResult?.new_damage_detected ? 'Yes — undisclosed damage visible' : 'No new damage detected',
      status: disputeResult?.new_damage_detected ? 'risk' : 'ok'
    },
    {
      label: 'Recommended Resolution',
      value: disputeResult?.recommended_action || 'Pending',
      status: disputeResult?.new_damage_detected ? 'risk' : 'ok'
    }
  ]

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      {/* Listing Selector Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Select Verified Order to Dispute</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            AI compares the seller&apos;s original verified photo against your received-item photo.
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <select
            value={selectedListingId}
            onChange={(e) => {
              setSelectedListingId(e.target.value)
              setReceivedImage(null)
              setReceivedPreview(null)
              setBuyerClaim('')
              setDisputeResult(null)
              setError(null)
            }}
            className="appearance-none w-full px-4 py-2.5 pr-10 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/70 dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent cursor-pointer"
          >
            {listings.map(l => (
              <option key={l.listing_id} value={l.listing_id}>
                {l.product_name} ({l.severity})
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        </div>
      </div>

      {/* Split-Screen Evidence & Claim Form */}
      {!disputeResult ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Original Verified Photo Preview */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Original Verified Listing
              </span>
              <span className="text-[11px] font-mono text-slate-400">{selectedListingId}</span>
            </div>
            <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 flex-1">
              {originalImageUrl ? (
                <img src={originalImageUrl} alt="Original verified listing" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <ImageIcon className="w-12 h-12 text-slate-300 dark:text-slate-600" />
                </div>
              )}
            </div>
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-white">{selectedListing?.product_name}</p>
              <p>Verified Condition: <span className="font-semibold">{selectedListing?.inspection?.severity || 'N/A'}</span></p>
            </div>
          </div>

          {/* Right: Buyer Received Photo + Claim Form */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-2xl p-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-2">
              <Gavel className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Submit Received-Item Evidence
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              Upload a clear photo of the item you received and explain the discrepancy.
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Buyer Received Photo *
                </label>
                <div
                  onClick={() => !receivedPreview && document.getElementById('dispute-image-upload').click()}
                  className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-400 rounded-2xl p-6 text-center transition-all cursor-pointer bg-slate-50/50 dark:bg-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="dispute-image-upload"
                    disabled={submitting}
                  />
                  {receivedPreview ? (
                    <div className="relative max-w-sm mx-auto">
                      <img src={receivedPreview} alt="Received item" className="rounded-xl shadow-sm max-h-56 object-cover w-full" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setReceivedImage(null)
                          setReceivedPreview(null)
                        }}
                        className="absolute top-2 right-2 p-1.5 bg-slate-900/80 text-white rounded-full hover:bg-rose-600 transition-colors cursor-pointer"
                        aria-label="Remove image"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <ImageIcon className="mx-auto h-10 w-10 text-slate-400 mb-2" />
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Click to upload received item photo</p>
                      <p className="text-xs text-slate-400 mt-1">JPG, PNG up to 10MB</p>
                    </>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Describe Your Claim *
                </label>
                <textarea
                  rows={4}
                  value={buyerClaim}
                  onChange={(e) => setBuyerClaim(e.target.value)}
                  placeholder="e.g., The screen has a deep crack in the corner that was not present in the verified listing photos."
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-y"
                  required
                />
              </div>

              {error && (
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 text-rose-700 text-sm flex items-center gap-2.5">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !receivedImage || !buyerClaim.trim()}
                className="w-full py-3.5 px-6 bg-indigo-600 text-white rounded-xl font-semibold text-sm hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Comparing Evidence with Gemini Vision...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Submit Dispute for AI Verdict
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* Official TrustLens Evidence Verdict Report */
        <div className="space-y-6 animate-slide-up">
          {/* Official Verdict Banner */}
          <div className={`rounded-2xl border p-6 shadow-sm ${verdict.color}`}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-sm ${verdict.badge}`}>
                  <VerdictIcon className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                      TrustLens Evidence Verdict
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/70 border border-black/10">
                      {disputeResult.recommended_action}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold">{disputeResult.verdict || verdict.label}</h2>
                  <p className="text-sm opacity-90 mt-1">{verdict.desc}</p>
                </div>
              </div>

              <button
                onClick={() => setDisputeResult(null)}
                className="self-start sm:self-center px-4 py-2 bg-white text-slate-800 border border-slate-200 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                File Another Dispute
              </button>
            </div>
          </div>

          {/* Split-Screen Visual Comparison */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200/80 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Original Verified Listing
              </div>
              <div className="aspect-[4/3] bg-slate-100">
                {originalImageUrl ? (
                  <img src={originalImageUrl} alt="Original listing" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="w-12 h-12 text-slate-300" />
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <span className={`w-2 h-2 rounded-full ${disputeResult.new_damage_detected ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                  Buyer Received Photo
                </span>
                {disputeResult.new_damage_detected && (
                  <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                    New Damage Flagged
                  </span>
                )}
              </div>
              <div className="aspect-[4/3] bg-slate-100 relative">
                {receivedPreview ? (
                  <img src={receivedPreview} alt="Received item" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="w-12 h-12 text-slate-300" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Itemized Discrepancy Breakdown & AI Explanation */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Itemized Discrepancy Breakdown</h3>
              <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                {discrepancyItems.map((item) => (
                  <div key={item.label} className="px-4 py-3 flex items-center justify-between text-sm bg-white">
                    <span className="text-slate-500 font-medium">{item.label}</span>
                    <span className={`font-semibold ${
                      item.status === 'risk' ? 'text-rose-600' : item.status === 'ok' ? 'text-emerald-600' : 'text-slate-900'
                    }`}>
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">AI Visual Analysis</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{disputeResult.explanation}</p>
              </div>
              <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-1.5 text-indigo-800">
                  <MessageSquare className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">Buyer&apos;s Submitted Claim</span>
                </div>
                <p className="text-sm text-indigo-900 whitespace-pre-wrap">{buyerClaim}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
