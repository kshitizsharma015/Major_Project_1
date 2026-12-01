import { useState, useEffect } from 'react'
import InspectionCertificate from './InspectionCertificate'
import { API_BASE_URL } from '../config'
import {
  Shield, Eye, DollarSign, Users, MessageSquare, Send,
  CheckCircle, AlertCircle, Info, Package, AlertTriangle,
  Image as ImageIcon, Download, ChevronLeft, ChevronRight,
  Award, Layers, Lock, Loader2
} from 'lucide-react'

const QUICK_QUESTIONS = [
  'Does the damage affect daily use?',
  'Is this price fair?',
  'Can I trust this seller?'
]

const SEVERITY_CONFIG = {
  'None / Like New': { color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle, label: 'Like New', shortGrade: 'A' },
  'Minor Cosmetic': { color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Info, label: 'Minor Cosmetic', shortGrade: 'B' },
  'Moderate Damage': { color: 'bg-amber-50 text-amber-700 border-amber-200', icon: AlertCircle, label: 'Moderate', shortGrade: 'C' },
  'Functional Risk': { color: 'bg-rose-50 text-rose-700 border-rose-200', icon: AlertCircle, label: 'Functional Risk', shortGrade: 'C' }
}

const FRAUD_CONFIG = {
  'Authentic': { color: 'bg-emerald-600 text-white', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle },
  'Suspicious': { color: 'bg-amber-500 text-white', badge: 'bg-amber-50 text-amber-700 border-amber-200', icon: AlertTriangle },
  'Flagged Duplicate': { color: 'bg-rose-600 text-white', badge: 'bg-rose-50 text-rose-700 border-rose-200', icon: AlertCircle }
}

const GRADE_STYLE = {
  'A': { bg: 'bg-emerald-600 text-white', soft: 'bg-emerald-50 text-emerald-700 border-emerald-200', title: 'Grade A — Like New' },
  'B': { bg: 'bg-amber-500 text-white', soft: 'bg-amber-50 text-amber-700 border-amber-200', title: 'Grade B — Cosmetic Wear' },
  'C': { bg: 'bg-rose-600 text-white', soft: 'bg-rose-50 text-rose-700 border-rose-200', title: 'Grade C — Functional Risk' },
}

const ANGLE_LABELS = {
  front: 'Front',
  back: 'Back',
  sides_ports: 'Sides / Ports'
}

function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(price || 0)
}

export default function BuyerView({ initialListingId }) {
  const [listings, setListings] = useState([])
  const [selectedListingId, setSelectedListingId] = useState(initialListingId || null)
  const [selectedListing, setSelectedListing] = useState(null)
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [messages, setMessages] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [sending, setSending] = useState(false)
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [showCertificate, setShowCertificate] = useState(false)

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/listings`)
      .then(r => r.json())
      .then(data => {
        const list = data.listings || []
        setListings(list)
        if (list.length > 0) {
          const hasInitial = initialListingId && list.some(l => l.listing_id === initialListingId)
          setSelectedListingId(hasInitial ? initialListingId : list[list.length - 1].listing_id)
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [initialListingId])

  useEffect(() => {
    if (!selectedListingId) return
    setDetailLoading(true)
    fetch(`${API_BASE_URL}/api/listings/` + selectedListingId)
      .then(r => r.json())
      .then(data => {
        setSelectedListing(data)
        setActiveImageIndex(0)
        setMessages([])
      })
      .catch(console.error)
      .finally(() => setDetailLoading(false))
  }, [selectedListingId])

  const sendChatMessage = async (question) => {
    if (!selectedListing?.listing_id || !question.trim() || sending) return
    const nextHistory = [...messages]
    setMessages(prev => [...prev, { role: 'user', content: question }])
    setInputValue('')
    setSending(true)

    try {
      const resp = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          listing_id: selectedListing.listing_id,
          question,
          history: JSON.stringify(nextHistory)
        })
      })
      const data = await resp.json()
      setMessages(prev => [...prev, { role: 'assistant', content: data.answer }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I could not process that question.' }])
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex gap-3 overflow-x-auto pb-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="w-64 h-20 rounded-2xl bg-white border border-slate-200/80 p-4 flex-shrink-0">
              <div className="skeleton h-4 w-3/4 rounded mb-2" />
              <div className="skeleton h-3 w-1/2 rounded" />
            </div>
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 h-96 rounded-2xl bg-white border border-slate-200/80 p-6">
            <div className="skeleton h-full w-full rounded-xl" />
          </div>
          <div className="lg:col-span-5 h-96 rounded-2xl bg-white border border-slate-200/80 p-6 space-y-4">
            <div className="skeleton h-6 w-1/2 rounded" />
            <div className="skeleton h-24 w-full rounded-xl" />
            <div className="skeleton h-32 w-full rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  if (!selectedListing && !detailLoading) {
    return (
      <div className="bg-white border border-slate-200/80 shadow-sm rounded-2xl text-center py-16 px-6 max-w-xl mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
          <Package className="w-8 h-8 text-slate-400" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">No Verified Listings Yet</h2>
        <p className="text-sm text-slate-500 mb-6">
          Run your first AI product inspection from the Seller Verification Studio.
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

  const severity = selectedListing?.inspection?.severity || 'Unknown'
  const fraudStatus = selectedListing?.fraud_analysis?.fraud_status || 'Unknown'
  const pricing = selectedListing?.pricing_trust?.fair_price_range
  const seller = selectedListing?.pricing_trust?.seller_trust
  const summary = selectedListing?.concierge_summary
  const defects = selectedListing?.inspection?.defects_detected || []
  const imageUrls = selectedListing?.image_urls || {}
  const consistency = selectedListing?.consistency || {
    angles_detected: [],
    missing_angles: [],
    consistency_verified: false,
    consistency_note: 'No multi-angle data available'
  }
  const proofOfPossession = selectedListing?.inspection?.proof_of_possession || {
    expected_code: '',
    detected_text: '',
    verified: false,
    note: 'No session code provided'
  }
  const refurbishedGrade = selectedListing?.refurbished_grade || { grade: 'B', label: 'Good / Cosmetic Wear', summary: '' }
  const repairMatrix = selectedListing?.repair_matrix || { total_estimated_repair_min: 0, total_estimated_repair_max: 0, repair_matrix: [] }

  const severityConfig = SEVERITY_CONFIG[severity] || { color: 'bg-slate-100 text-slate-700 border-slate-200', icon: Info, label: severity, shortGrade: 'B' }
  const fraudConfig = FRAUD_CONFIG[fraudStatus] || { color: 'bg-slate-700 text-white', badge: 'bg-slate-100 text-slate-700 border-slate-200', icon: Info }
  const gradeStyle = GRADE_STYLE[refurbishedGrade.grade] || GRADE_STYLE['B']

  const SeverityIcon = severityConfig.icon
  const FraudIcon = fraudConfig.icon

  const angleList = Object.keys(imageUrls).map(angle => ({
    id: angle,
    label: ANGLE_LABELS[angle] || angle,
    url: API_BASE_URL + imageUrls[angle]
  }))
  const galleryImages = angleList.length > 0 ? angleList : [{ id: 'placeholder', label: 'No images', url: null }]

  const navigateImage = (dir) => {
    if (galleryImages.length <= 1) return
    setActiveImageIndex(prev => (prev + dir + galleryImages.length) % galleryImages.length)
  }

  const trustScore = seller?.trust_score || 0
  const circumference = 2 * Math.PI * 52

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Listing Switcher Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Verified Marketplace Listings ({listings.length})
          </span>
          <button
            onClick={() => setShowCertificate(true)}
            disabled={!selectedListing}
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs sm:text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-sm flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download Verified Certificate (PDF)
          </button>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-1">
          {listings.map(l => {
            const isSelected = l.listing_id === selectedListingId
            const sev = SEVERITY_CONFIG[l.severity] || { shortGrade: 'B', color: 'bg-slate-100 text-slate-700 border-slate-200' }
            const gStyle = GRADE_STYLE[sev.shortGrade] || GRADE_STYLE['B']
            return (
              <button
                key={l.listing_id}
                onClick={() => setSelectedListingId(l.listing_id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all flex-shrink-0 min-w-[240px] cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50/70 dark:bg-indigo-950/60 border-indigo-500 ring-2 ring-indigo-500/20'
                    : 'bg-slate-50/60 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0 ${gStyle.bg}`}>
                  {sev.shortGrade}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{l.product_name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{formatPrice(l.recommended_price)}</span>
                    <span className="text-[11px] text-slate-400">•</span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{l.seller_name}</span>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Main Two-Column Grid */}
      {detailLoading || !selectedListing ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading verified inspection report...</p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column (7 cols): Gallery, Badges, AI Summary, Repair Matrix */}
          <div className="lg:col-span-7 space-y-6">
            {/* Multi-Angle Image Gallery */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="relative aspect-[4/3] bg-slate-100">
                {galleryImages[activeImageIndex]?.url ? (
                  <img
                    src={galleryImages[activeImageIndex].url}
                    alt={galleryImages[activeImageIndex].label}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="w-16 h-16 text-slate-300" />
                  </div>
                )}

                {/* Floating Top-Left Trust Badges */}
                <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                  <span className={`px-3 py-1.5 rounded-full text-xs font-semibold shadow-sm flex items-center gap-1.5 ${fraudConfig.color}`}>
                    <FraudIcon className="w-3.5 h-3.5" />
                    {fraudStatus}
                  </span>
                  <span className={`px-3 py-1.5 rounded-full text-xs font-semibold shadow-sm flex items-center gap-1.5 ${
                    proofOfPossession.verified ? 'bg-slate-900/90 text-white' : 'bg-white/90 text-slate-700'
                  }`}>
                    <Lock className="w-3.5 h-3.5" />
                    {proofOfPossession.verified ? 'Physical Ownership Verified' : 'Ownership Unverified'}
                  </span>
                </div>

                {/* Floating Top-Right Grade Emblem */}
                <div className="absolute top-4 right-4">
                  <div className={`px-3.5 py-2 rounded-xl font-bold text-xs shadow-sm flex items-center gap-1.5 ${gradeStyle.bg}`}>
                    <Award className="w-4 h-4" />
                    Grade {refurbishedGrade.grade}
                  </div>
                </div>

                {/* Navigation Arrows */}
                {galleryImages.length > 1 && (
                  <>
                    <button
                      onClick={() => navigateImage(-1)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 shadow-md text-slate-700 hover:bg-white flex items-center justify-center cursor-pointer"
                      aria-label="Previous image"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => navigateImage(1)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 shadow-md text-slate-700 hover:bg-white flex items-center justify-center cursor-pointer"
                      aria-label="Next image"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}

                {/* Bottom Angle Label */}
                <div className="absolute bottom-3 left-4 px-3 py-1 rounded-full bg-slate-900/75 text-white text-xs font-medium backdrop-blur-sm">
                  {galleryImages[activeImageIndex]?.label}
                </div>
              </div>

              {/* Thumbnail Strip */}
              {galleryImages.length > 1 && (
                <div className="border-t border-slate-100 p-3 flex gap-3 overflow-x-auto bg-slate-50/50">
                  {galleryImages.map((img, i) => (
                    <button
                      key={img.id}
                      onClick={() => setActiveImageIndex(i)}
                      className={`relative flex-shrink-0 w-20 h-16 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                        i === activeImageIndex
                          ? 'border-indigo-600 shadow-sm'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      {img.url ? (
                        <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-slate-100">
                          <ImageIcon className="w-5 h-5 text-slate-300" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Header & Condition Badges */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                    <span className="font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">{selectedListing.category}</span>
                    <span>•</span>
                    <span className="font-mono">{selectedListing.listing_id}</span>
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">{selectedListing.product_name}</h2>
                </div>
                <span className={`self-start px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${severityConfig.color}`}>
                  <SeverityIcon className="w-3.5 h-3.5" />
                  {severityConfig.label}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className={`px-3 py-1 rounded-lg border text-xs font-semibold ${gradeStyle.soft}`}>
                  {gradeStyle.title}
                </span>
                <span className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium">
                  EXIF: {selectedListing.fraud_analysis?.exif_present ? 'Present' : 'Missing'}
                </span>
                {selectedListing.verification_hash && (
                  <span className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-mono">
                    SHA-256: {selectedListing.verification_hash.slice(0, 12)}…
                  </span>
                )}
              </div>
            </div>

            {/* Concierge AI Summary */}
            {summary && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6">
                <h3 className="font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  Verified Condition Summary
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">{summary.buyer_explanation}</p>
                {summary.highlights?.length > 0 && (
                  <ul className="space-y-2.5">
                    {summary.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                        <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Component-Level Repair Cost & Usability Matrix */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  Component-Level Repair & Usability Matrix
                </h3>
                <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                  Est. Repair: {formatPrice(repairMatrix.total_estimated_repair_min)} – {formatPrice(repairMatrix.total_estimated_repair_max)}
                </span>
              </div>

              {defects.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {defects.map((d, i) => (
                    <span key={i} className="px-2.5 py-1 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded-lg text-xs font-semibold capitalize">
                      {d}
                    </span>
                  ))}
                </div>
              )}

              <div className="overflow-x-auto border border-slate-200/80 dark:border-slate-800 rounded-xl">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200/80 dark:border-slate-800">
                    <tr>
                      <th className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Component / Defect</th>
                      <th className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Usability Impact</th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Est. Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {repairMatrix.repair_matrix?.length > 0 ? (
                      repairMatrix.repair_matrix.map((item, i) => (
                        <tr key={i} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                          <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200 capitalize">{item.defect}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              item.impact === 'Critical Functional Risk' || item.impact === 'high'
                                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                                : item.impact === 'Moderate Impact' || item.impact === 'medium'
                                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                                  : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            }`}>
                              {item.impact}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-slate-700 dark:text-slate-300 font-semibold">
                            {formatPrice(item.min_cost)} – {formatPrice(item.max_cost)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="3" className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                          No defects detected — zero repair cost estimated.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {selectedListing.inspection?.usability_note && (
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  <strong>Usability Note:</strong> {selectedListing.inspection.usability_note}
                </p>
              )}
            </div>
          </div>

          {/* Right Column (5 cols): Fair Price, Seller Trust, Consistency, AI Chat */}
          <div className="lg:col-span-5 space-y-6">
            {/* Fair Price Range Card */}
            {pricing && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    Fair Resale Valuation
                  </h3>
                  <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-2.5 py-1 rounded-full">
                    {Math.round(pricing.depreciation_multiplier * 100)}% of Retail
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/70 rounded-xl text-center border border-slate-100 dark:border-slate-700">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Min Fair</p>
                    <p className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">{formatPrice(pricing.min_price)}</p>
                  </div>
                  <div className="p-3 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl text-center border border-indigo-200 dark:border-indigo-800">
                    <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">Recommended</p>
                    <p className="font-extrabold text-indigo-700 dark:text-indigo-300 text-lg mt-0.5">{formatPrice(pricing.recommended_price)}</p>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/70 rounded-xl text-center border border-slate-100 dark:border-slate-700">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Max Fair</p>
                    <p className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">{formatPrice(pricing.max_price)}</p>
                  </div>
                </div>

                {/* Visual Range Bar */}
                <div className="pt-1">
                  <div className="relative h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 via-indigo-600 to-amber-500 rounded-full" />
                  </div>
                  <div className="relative h-3 -mt-2.5 flex items-center justify-center">
                    <div className="w-4 h-4 rounded-full bg-white border-2 border-indigo-600 shadow-md" />
                  </div>
                  <div className="flex justify-between text-[11px] font-mono text-slate-500 mt-1">
                    <span>{formatPrice(pricing.min_price)}</span>
                    <span>Retail: {formatPrice(pricing.base_price)}</span>
                    <span>{formatPrice(pricing.max_price)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Seller Trust Score Meter */}
            {seller && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    Seller Trust Profile
                  </h3>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {seller.reliability_tier} Tier
                  </span>
                </div>

                <div className="flex items-center gap-5 mb-5">
                  <div className="relative w-28 h-28 flex-shrink-0">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                      <circle cx="60" cy="60" r="52" fill="none" stroke="#e2e8f0" strokeWidth="10" className="dark:stroke-slate-700" />
                      <circle
                        cx="60"
                        cy="60"
                        r="52"
                        fill="none"
                        stroke={trustScore >= 80 ? '#10b981' : trustScore >= 60 ? '#f59e0b' : '#e11d48'}
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={circumference * (1 - trustScore / 100)}
                        className="transition-all duration-700"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{trustScore}</span>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase">/ 100</span>
                    </div>
                  </div>

                  <div className="flex-1 space-y-2 text-xs">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{seller.name}</p>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Past Listings</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{seller.past_listings}</span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Disclosure Accuracy</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">{seller.accuracy_rate_pct}%</span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Disputes</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{seller.disputes}</span>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">
                  {seller.summary}
                </p>
              </div>
            )}

            {/* Multi-Angle Consistency */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  Multi-Angle Consistency
                </h3>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                  consistency.consistency_verified
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                }`}>
                  {consistency.consistency_verified ? 'Consistent' : 'Inconsistent'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {consistency.angles_detected?.map((a, i) => (
                  <span key={i} className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-lg text-xs font-medium">
                    ✓ {ANGLE_LABELS[a] || a}
                  </span>
                ))}
                {consistency.missing_angles?.map((a, i) => (
                  <span key={i} className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium">
                    Missing: {ANGLE_LABELS[a] || a}
                  </span>
                ))}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{consistency.consistency_note}</p>
            </div>

            {/* Ask TrustLens AI Chat Panel */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-800/50">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
                    <MessageSquare className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Ask TrustLens AI</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Grounded in this verified report</p>
                  </div>
                </div>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </div>

              <div className="p-4 space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_QUESTIONS.map((q, i) => (
                    <button
                      key={i}
                      onClick={() => sendChatMessage(q)}
                      disabled={sending}
                      className="px-3 py-1.5 text-xs font-medium bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800 rounded-full hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {messages.length === 0 && (
                    <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-6">
                      Ask any question about defects, pricing, or seller reliability.
                    </p>
                  )}
                  {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-indigo-600 text-white rounded-br-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-sm'
                      }`}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {sending && (
                    <div className="flex justify-start">
                      <div className="px-3.5 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 rounded-bl-sm flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    sendChatMessage(inputValue)
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="Ask about this listing..."
                    className="flex-1 px-3.5 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    disabled={sending}
                  />
                  <button
                    type="submit"
                    disabled={!inputValue.trim() || sending}
                    className="px-3.5 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer"
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Certificate Modal */}
      {showCertificate && selectedListing && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm overflow-y-auto p-4 sm:p-8 flex justify-center items-start">
          <div className="w-full max-w-[210mm] rounded-2xl overflow-hidden shadow-2xl">
            <InspectionCertificate
              listing={selectedListing}
              onClose={() => setShowCertificate(false)}
            />
          </div>
        </div>
      )}
    </div>
  )
}
