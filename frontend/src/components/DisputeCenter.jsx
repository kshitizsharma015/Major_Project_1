import { useState, useEffect } from 'react'
import { AlertTriangle, CheckCircle, Image, Send, Shield, AlertCircle, Gavel, MessageSquare, ChevronDown, X } from 'lucide-react'

const VERDICT_CONFIG = {
  'Refund': { label: 'Full Refund Recommended', color: 'bg-rose-50 dark:bg-rose-900/30 border-rose-200/50 dark:border-rose-800/50 text-rose-800 dark:text-rose-300', icon: AlertCircle, desc: 'Significant discrepancy or undisclosed damage found. Full refund recommended.' },
  'Partial Refund': { label: 'Partial Refund Recommended', color: 'bg-amber-50 dark:bg-amber-900/30 border-amber-200/50 dark:border-amber-800/50 text-amber-800 dark:text-amber-300', icon: AlertTriangle, desc: 'Minor discrepancies found. Partial compensation suggested.' },
  'Return & Replace': { label: 'Return & Replace Recommended', color: 'bg-rose-50 dark:bg-rose-900/30 border-rose-200/50 dark:border-rose-800/50 text-rose-800 dark:text-rose-300', icon: AlertCircle, desc: 'Significant damage not disclosed. Return and replacement recommended.' },
  'No Action': { label: 'Dispute Rejected — No Action', color: 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200/50 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300', icon: CheckCircle, desc: 'Received item matches original listing condition. Listing stands.' },
  'Request More Evidence': { label: 'More Evidence Requested', color: 'bg-slate-100 dark:bg-slate-800 border-slate-200/50 dark:border-slate-700/50 text-slate-800 dark:text-slate-300', icon: AlertTriangle, desc: 'Visual comparison is inconclusive. Additional photos or details needed.' },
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
  const [showReport, setShowReport] = useState(false)
  const [disputeResult, setDisputeResult] = useState(null)

  useEffect(() => {
    fetch('http://localhost:8000/api/listings')
      .then(r => r.json())
      .then(data => {
        setListings(data.listings)
        if (data.listings.length > 0) {
          setSelectedListingId(data.listings[0].listing_id)
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedListingId) return
    fetch('http://localhost:8000/api/listings/' + selectedListingId)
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
      setError('Please upload the received item photo')
      return
    }
    if (!buyerClaim.trim()) {
      setError('Please describe your dispute claim')
      return
    }

    setSubmitting(true)
    setShowReport(false)

    const fd = new FormData()
    fd.append('listing_id', selectedListingId)
    fd.append('received_image', receivedImage)
    fd.append('buyer_claim', buyerClaim)

    try {
      const resp = await fetch('http://localhost:8000/api/dispute', {
        method: 'POST',
        body: fd
      })
      const data = await resp.json()
      if (!resp.ok) throw new Error(data.detail || 'Dispute filing failed')

      setDisputeResult(data.dispute)
      setShowReport(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-600 to-rose-500 flex items-center justify-center mx-auto mb-4 animate-pulse">
            <AlertTriangle className="w-8 h-8 text-white" />
          </div>
          <p className="text-slate-600 dark:text-slate-400">Loading listings...</p>
        </div>
      </div>
    )
  }

  if (!selectedListingId) {
    return (
      <div className="text-center py-16">
        <div className="w-20 h-20 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-4">
          <Shield className="w-10 h-10 text-slate-300 dark:text-slate-600" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">No Listings Available</h2>
        <p className="text-slate-600 dark:text-slate-400 mb-6">Create a listing first from Seller Upload</p>
        <button
          onClick={() => window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'seller' }))}
          className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors"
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
  const imageUrl = primaryImageUrl ? 'http://localhost:8000' + primaryImageUrl : null
  const verdict = disputeResult
    ? (VERDICT_CONFIG[disputeResult.recommended_action] || VERDICT_CONFIG['Request More Evidence'])
    : VERDICT_CONFIG['Request More Evidence']
  const VerdictIcon = verdict.icon

  return (
    <div className="animate-fade-in">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header with listing selector */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
              Dispute Center
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1">File evidence-based disputes with AI damage verification</p>
          </div>
          <div className="relative w-full sm:w-72">
            <select
              value={selectedListingId}
              onChange={(e) => {
                setSelectedListingId(e.target.value)
                setReceivedImage(null)
                setReceivedPreview(null)
                setBuyerClaim('')
                setShowReport(false)
              }}
              className="appearance-none w-full px-4 py-3 pr-12 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent cursor-pointer"
            >
              {listings.map(l => (
                <option key={l.listing_id} value={l.listing_id}>
                  {l.product_name} — {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(l.recommended_price)} ({l.severity})
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* File Dispute Form */}
        {!showReport && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-6 md:p-8 card-hover">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">File a Dispute</h2>
                <p className="text-slate-600 dark:text-slate-400">Upload a photo of the item you received and describe the issue</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Received Item Photo Upload */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Received Item Photo *
                </label>
                <div className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-2xl p-6 md:p-8 text-center transition-all hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/10">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="dispute-image-upload"
                    disabled={submitting}
                  />
                  {receivedPreview ? (
                    <div className="relative max-w-md mx-auto">
                      <img
                        src={receivedPreview}
                        alt="Received item"
                        className="rounded-xl shadow-lg max-h-72 object-cover w-full"
                      />
                      <button
                        type="button"
                        onClick={() => { setReceivedImage(null); setReceivedPreview(null); }}
                        className="absolute top-3 right-3 p-2 bg-rose-500 text-white rounded-full hover:bg-rose-600 transition-colors shadow-lg"
                        aria-label="Remove image"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <Image className="mx-auto h-14 w-14 text-slate-400 dark:text-slate-500 mb-4" />
                      <p className="text-slate-600 dark:text-slate-400 mb-2 text-lg">Click to upload received item photo</p>
                      <p className="text-sm text-slate-500 dark:text-slate-500">PNG, JPG up to 10MB</p>
                      <button
                        type="button"
                        onClick={() => document.getElementById('dispute-image-upload').click()}
                        className="mt-4 px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors"
                      >
                        Choose File
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Buyer Claim */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Describe Your Claim *
                </label>
                <textarea
                  rows={5}
                  value={buyerClaim}
                  onChange={(e) => setBuyerClaim(e.target.value)}
                  placeholder="e.g., The screen has a crack that wasn't visible in the listing photos. The bottom right corner has significant damage affecting usability."
                  className="w-full px-4 py-4 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors resize-y min-h-[120px]"
                  required
                />
              </div>

              {error && (
                <div className="bg-rose-50 dark:bg-rose-900/20 border border-rose-200/50 dark:border-rose-800/50 rounded-xl p-4 text-rose-700 dark:text-rose-300 flex items-center gap-3 animate-fade-in">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !receivedImage || !buyerClaim.trim()}
                className="w-full py-4 px-6 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <Send className="w-5 h-5 animate-spin" />
                    Analyzing Evidence...
                  </>
                ) : (
                  <>
                    <Gavel className="w-5 h-5" />
                    Submit Dispute for AI Review
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Dispute Result Report */}
        {showReport && disputeResult && (
          <div className="space-y-6 animate-slide-up">
            {/* Report Header */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-6 md:p-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                  <Shield className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white">TrustLens Evidence Report</h2>
                  <p className="text-slate-600 dark:text-slate-400">AI-powered damage verification analysis</p>
                </div>
                <div className="ml-auto">
                  <button
                    onClick={() => setShowReport(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                  >
                    File New Dispute
                  </button>
                </div>
              </div>

              {/* Split-Screen Evidence Comparison */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <Image className="w-5 h-5 text-indigo-600" />
                  Visual Evidence Comparison
                </h3>
                <div className="grid gap-6 md:grid-cols-2">
                  {/* Original Listing */}
                  <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200/50 dark:border-slate-700/50 overflow-hidden">
                    <div className="px-4 py-3 bg-slate-100 dark:bg-slate-800 border-b border-slate-200/50 dark:border-slate-700/50">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        Original Verified Listing
                      </div>
                    </div>
                    <div className="aspect-[4/3] overflow-hidden">
                      {imageUrl ? (
                        <img src={imageUrl} alt="Original listing" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Image className="w-12 h-12 text-slate-300 dark:text-slate-600" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Received Item */}
                  <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200/50 dark:border-slate-700/50 overflow-hidden">
                    <div className="px-4 py-3 bg-slate-100 dark:bg-slate-800 border-b border-slate-200/50 dark:border-slate-700/50">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                        <div className={`w-2 h-2 rounded-full ${disputeResult.new_damage_detected ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                        Buyer Received Item
                      </div>
                    </div>
                    <div className="aspect-[4/3] overflow-hidden relative">
                      {receivedPreview ? (
                        <img src={receivedPreview} alt="Received item" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Image className="w-12 h-12 text-slate-300 dark:text-slate-600" />
                        </div>
                      )}
                      {disputeResult.new_damage_detected && (
                        <div className="absolute inset-0 bg-rose-500/10 border-2 border-rose-500/30 pointer-events-none" />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Verdict Banner */}
              <div className="mb-6">
                <div className={`rounded-2xl border p-6 ${verdict.color} flex items-start gap-4`}>
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${verdict.color.replace('bg-', 'bg-').replace('dark:bg-', 'dark:bg-').split(' ')[0]}/20` }}>
                    <VerdictIcon className="w-6 h-6" style={{ color: verdict.color.includes('emerald') ? '#059669' : verdict.color.includes('amber') ? '#d97706' : verdict.color.includes('rose') ? '#e11d48' : '#64748b' }} />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold mb-1">{disputeResult.verdict || verdict.label}</h3>
                    <p className="text-sm">{verdict.desc}</p>
                  </div>
                </div>
              </div>

              {/* Analysis Details */}
              <div className="grid gap-4 md:grid-cols-2 mb-6">
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-5 border border-slate-200/50 dark:border-slate-700/50">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">New Damage Detected</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    {disputeResult.new_damage_detected ? (
                      <>
                        <AlertCircle className="w-5 h-5 text-rose-500" />
                        Yes
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-5 h-5 text-emerald-500" />
                        No
                      </>
                    )}
                  </p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-5 border border-slate-200/50 dark:border-slate-700/50">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Confidence Score</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">
                    {Math.round((disputeResult.confidence || 0.85) * 100)}%
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-5 border border-slate-200/50 dark:border-slate-700/50 mb-6">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">AI Analysis</p>
                <p className="text-slate-700 dark:text-slate-300">{disputeResult.explanation}</p>
              </div>

              {/* Recommended Action */}
              <div className={`rounded-xl p-5 border ${verdict.color} mb-6`}>
                <div className="flex items-center gap-2 mb-2">
                  <Gavel className="w-5 h-5" />
                  <p className="text-xs font-medium uppercase tracking-wide">Recommended Action</p>
                </div>
                <p className="font-medium">{disputeResult.recommended_action}</p>
              </div>

              {/* Buyer's Claim */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200/50 dark:border-blue-800/50 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-2">
                  <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <p className="text-xs font-medium text-blue-900 dark:text-blue-200 uppercase tracking-wide">Buyer's Claim</p>
                </div>
                <p className="text-blue-800 dark:text-blue-300 whitespace-pre-wrap">{buyerClaim}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}