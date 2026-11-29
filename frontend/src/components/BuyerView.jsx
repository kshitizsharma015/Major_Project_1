import { useState, useEffect } from 'react'
import InspectionCertificate from './InspectionCertificate'
import {
  ChevronDown, Shield, Eye, DollarSign, Users, MessageSquare,
  Send, Zap, CheckCircle, AlertCircle, Info, Star, Package, AlertTriangle, Image as ImageIcon, Download,
  ChevronLeft, ChevronRight, Star as StarIcon, MapPin, Truck, RotateCcw
} from 'lucide-react'

const QUICK_QUESTIONS = [
  "Does the damage affect daily use?",
  "Is this price fair?",
  "Can I trust this seller?"
]

const SEVERITY_CONFIG = {
  'None / Like New': { color: 'badge-verified', icon: CheckCircle, label: 'Like New' },
  'Minor Cosmetic': { color: 'badge-cosmetic', icon: Info, label: 'Minor' },
  'Moderate Damage': { color: 'badge-cosmetic', icon: AlertCircle, label: 'Moderate' },
  'Functional Risk': { color: 'badge-risk', icon: AlertCircle, label: 'Risk' }
}

const FRAUD_CONFIG = {
  'Authentic': { color: 'badge-authentic', icon: CheckCircle },
  'Suspicious': { color: 'badge-suspicious', icon: AlertCircle },
  'Flagged Duplicate': { color: 'badge-flagged', icon: AlertCircle }
}

const TIER_CONFIG = {
  'Excellent': { color: 'badge-grade-a', icon: Star },
  'Good': { color: 'badge-grade-b', icon: CheckCircle },
  'Fair': { color: 'badge-grade-c', icon: AlertCircle },
  'Poor': { color: 'badge-grade-d', icon: AlertCircle }
}

const ANGLE_LABELS = {
  front: 'Front',
  back: 'Back',
  sides_ports: 'Sides/Ports'
}

const GRADE_EMOJIS = {
  'A': '🏆',
  'B': '✨',
  'C': '📦',
  'D': '⚠️'
}

function getConfig(config, key, fallback) {
  return config[key] || fallback
}

function formatPrice(price) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(price)
}

export default function BuyerView({ initialListingId }) {
  const [listings, setListings] = useState([])
  const [selectedListingId, setSelectedListingId] = useState(initialListingId || null)
  const [selectedListing, setSelectedListing] = useState(null)
  const [loading, setLoading] = useState(true)
  const [chatOpen, setChatOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [sending, setSending] = useState(false)
  const [viewMode, setViewMode] = useState('gallery')
  const [activeImage, setActiveImage] = useState(null)
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [showCertificate, setShowCertificate] = useState(false)

  useEffect(() => {
    fetch('http://localhost:8000/api/listings')
      .then(r => r.json())
      .then(data => {
        setListings(data.listings)
        if (data.listings.length > 0) {
          const hasInitial = initialListingId && data.listings.some(l => l.listing_id === initialListingId)
          setSelectedListingId(hasInitial ? initialListingId : data.listings[0].listing_id)
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [initialListingId])

  useEffect(() => {
    if (!selectedListingId) return
    fetch('http://localhost:8000/api/listings/' + selectedListingId)
      .then(r => r.json())
      .then(data => {
        setSelectedListing(data)
        setViewMode('gallery')
        setActiveImageIndex(0)
      })
      .catch(console.error)
  }, [selectedListingId])

  const handleQuickQuestion = async (question) => {
    if (!selectedListing?.listing_id) return

    setMessages(prev => [...prev, { role: 'user', content: question }])
    setInputValue('')
    setSending(true)

    try {
      const resp = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          listing_id: selectedListing.listing_id,
          question,
          history: JSON.stringify(messages)
        })
      })
      const data = await resp.json()
      setMessages(prev => [...prev, { role: 'assistant', content: data.answer }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I could not process that question.' }])
    } finally {
      setSending(false)
    }
  }

  const handleSend = async (e) => {
    e.preventDefault()
    if (!inputValue.trim() || sending) return

    const question = inputValue
    setMessages(prev => [...prev, { role: 'user', content: question }])
    setInputValue('')
    setSending(true)

    try {
      const resp = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          listing_id: selectedListing.listing_id,
          question,
          history: JSON.stringify(messages)
        })
      })
      const data = await resp.json()
      setMessages(prev => [...prev, { role: 'assistant', content: data.answer }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I could not process that question.' }])
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <p className="text-slate-600 dark:text-slate-400">Loading listings...</p>
        </div>
      </div>
    )
  }

  if (!selectedListing) {
    return (
      <div className="text-center py-16">
        <div className="w-20 h-20 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-4">
          <Shield className="w-10 h-10 text-slate-300 dark:text-slate-600" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">No Listings Yet</h2>
        <p className="text-slate-600 dark:text-slate-400 mb-6">Create your first listing from the Seller Upload tab</p>
        <button
          onClick={() => window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'seller' }))}
          className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors"
        >
          Go to Seller Upload
        </button>
      </div>
    )
  }

  const severity = selectedListing.inspection?.severity || 'Unknown'
  const fraudStatus = selectedListing.fraud_analysis?.fraud_status || 'Unknown'
  const pricing = selectedListing.pricing_trust?.fair_price_range
  const seller = selectedListing.pricing_trust?.seller_trust
  const summary = selectedListing.concierge_summary
  const defects = selectedListing.inspection?.defects_detected || []
  const imageUrls = selectedListing.image_urls || {}
  const primaryImageUrl = imageUrls.front || imageUrls.back || imageUrls.sides_ports || null
  const consistency = selectedListing.consistency || {
    angles_detected: [],
    missing_angles: [],
    consistency_verified: false,
    consistency_note: 'No multi-angle data available'
  }
  const proofOfPossession = selectedListing.inspection?.proof_of_possession || {
    expected_code: '',
    detected_text: '',
    verified: false,
    note: 'No session code provided'
  }

  const refurbishedGrade = selectedListing.refurbished_grade || { grade: 'B', label: 'Good / Cosmetic Wear', summary: '' }
  const repairMatrix = selectedListing.repair_matrix || { total_estimated_repair_min: 0, total_estimated_repair_max: 0, repair_matrix: [] }

  const severityConfig = getConfig(SEVERITY_CONFIG, severity, { color: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200', icon: Info, label: severity })
  const fraudConfig = getConfig(FRAUD_CONFIG, fraudStatus, { color: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200', icon: Info })
  const tierConfig = getConfig(TIER_CONFIG, seller?.reliability_tier, { color: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200', icon: Info })

  const SeverityIcon = severityConfig.icon
  const FraudIcon = fraudConfig.icon
  const TierIcon = tierConfig.icon

  const angleList = Object.keys(imageUrls).map(angle => ({
    id: angle,
    label: ANGLE_LABELS[angle] || angle,
    url: 'http://localhost:8000' + imageUrls[angle]
  }))

  const galleryImages = angleList.length > 0 ? angleList : [{ id: 'placeholder', label: 'No images', url: null }]

  const navigateImage = (dir) => {
    if (galleryImages.length <= 1) return
    setActiveImageIndex(prev => (prev + dir + galleryImages.length) % galleryImages.length)
  }

  // Trust score meter calculation
  const trustScore = seller?.trust_score || 0
  const trustAngle = Math.max(0, Math.min(180, (trustScore / 100) * 180))

  return (
    <div className="animate-fade-in">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header with listing selector and actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
              Buyer View
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1">Verified product details and condition report</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <div className="relative flex-1">
              <select
                value={selectedListingId}
                onChange={(e) => setSelectedListingId(e.target.value)}
                className="appearance-none w-full px-4 py-3 pr-12 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent cursor-pointer"
              >
                {listings.map(l => (
                  <option key={l.listing_id} value={l.listing_id}>
                    {l.product_name} — {formatPrice(l.recommended_price)} ({l.severity})
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
            </div>
            <button
              onClick={() => setShowCertificate(true)}
              disabled={!selectedListing}
              className="px-5 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25"
            >
              <Download className="w-4 h-4" />
              Download Certificate
            </button>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Column: Gallery & Details */}
          <div className="lg:col-span-7 space-y-6">
            {/* Image Gallery */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 overflow-hidden">
              {/* Main Image */}
              <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800">
                {viewMode === 'gallery' && activeImage ? (
                  <img
                    src={activeImage}
                    alt="Product view"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  galleryImages[activeImageIndex]?.url ? (
                    <img
                      src={galleryImages[activeImageIndex].url}
                      alt={galleryImages[activeImageIndex].label}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-16 h-16 text-slate-300 dark:text-slate-600" />
                    </div>
                  )
                )}

                {/* Gallery navigation arrows */}
                {galleryImages.length > 1 && (
                  <>
                    <button
                      onClick={() => navigateImage(-1)}
                      className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm shadow-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition-all flex items-center justify-center"
                      aria-label="Previous image"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => navigateImage(1)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm shadow-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition-all flex items-center justify-center"
                      aria-label="Next image"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}

                {/* Image counter */}
                {galleryImages.length > 1 && (
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1">
                    {galleryImages.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveImageIndex(i)}
                        className={`w-2 h-2 rounded-full transition-all ${
                          i === activeImageIndex
                            ? 'bg-white dark:bg-slate-900 w-6'
                            : 'bg-white/50 dark:bg-slate-900/50 hover:bg-white/75'
                        }`}
                        aria-label={`View image ${i + 1}`}
                      />
                    ))}
                  </div>
                )}

                {/* Grade badge overlay */}
                <div className="absolute top-4 right-4">
                  <div className={`px-3 py-1.5 rounded-xl font-bold text-sm flex items-center gap-1.5 ${refurbishedGrade.grade === 'A' ? 'badge-grade-a' : refurbishedGrade.grade === 'B' ? 'badge-grade-b' : refurbishedGrade.grade === 'C' ? 'badge-grade-c' : 'badge-grade-d'}`}>
                    <span>{GRADE_EMOJIS[refurbishedGrade.grade] || '📦'}</span>
                    <span>{refurbishedGrade.grade}</span>
                  </div>
                </div>
              </div>

              {/* Thumbnail Strip */}
              {galleryImages.length > 1 && (
                <div className="border-t border-slate-200/50 dark:border-slate-700/50 p-4">
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {galleryImages.map((img, i) => (
                      <button
                        key={img.id}
                        onClick={() => setActiveImageIndex(i)}
                        className={`flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                          i === activeImageIndex
                            ? 'border-indigo-500 shadow-lg shadow-indigo-500/25'
                            : 'border-transparent hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                        aria-label={`View ${img.label}`}
                        aria-current={i === activeImageIndex ? 'true' : 'false'}
                      >
                        {img.url ? (
                          <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-800">
                            <ImageIcon className="w-6 h-6 text-slate-300" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Badges Row */}
            <div className="flex flex-wrap gap-3">
              <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl ${fraudConfig.color}`}>
                <FraudIcon className="w-4 h-4" />
                <span className="font-medium text-sm">Authenticity: {fraudStatus}</span>
              </div>
              <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl ${severityConfig.color}`}>
                <SeverityIcon className="w-4 h-4" />
                <span className="font-medium text-sm">Condition: {severityConfig.label}</span>
              </div>
              {selectedListing.fraud_analysis?.exif_present !== undefined && (
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 border border-blue-200/50 dark:border-blue-800/50">
                  <Info className="w-4 h-4" />
                  <span className="font-medium text-sm">
                    EXIF: {selectedListing.fraud_analysis.exif_present ? 'Present' : 'Missing'}
                  </span>
                </div>
              )}
              <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl ${proofOfPossession.verified ? 'badge-verified' : 'badge-risk'}`}>
                <Shield className="w-4 h-4" />
                <span className="font-medium text-sm">Ownership: {proofOfPossession.verified ? 'Verified' : 'Unverified'}</span>
              </div>
              <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl ${refurbishedGrade.grade === 'A' ? 'badge-grade-a' : refurbishedGrade.grade === 'B' ? 'badge-grade-b' : refurbishedGrade.grade === 'C' ? 'badge-grade-c' : 'badge-grade-d'}`}>
                <StarIcon className="w-4 h-4" />
                <span className="font-medium text-sm">Refurbished: Grade {refurbishedGrade.grade}</span>
              </div>
            </div>

            {/* AI Summary */}
            {summary && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-6 card-hover">
                <h3 className="font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-indigo-600" />
                  AI Summary
                </h3>
                <p className="text-slate-700 dark:text-slate-300 mb-4 leading-relaxed">{summary.buyer_explanation}</p>
                {summary.highlights && summary.highlights.length > 0 && (
                  <ul className="space-y-2">
                    {summary.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-3 text-slate-600 dark:text-slate-400">
                        <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Detected Defects */}
            {defects.length > 0 && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-6 card-hover">
                <h3 className="font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-600" />
                  Detected Defects
                </h3>
                <div className="flex flex-wrap gap-2">
                  {defects.map((d, i) => (
                    <span key={i} className="px-3 py-1.5 bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 border border-amber-200/50 dark:border-amber-800/50 rounded-xl text-sm font-medium">
                      {d}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                  {selectedListing.inspection?.usability_note}
                </p>
              </div>
            )}

            {defects.length === 0 && selectedListing.inspection?.usability_note && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-6 card-hover">
                <h3 className="font-semibold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                  Usability
                </h3>
                <p className="text-slate-700 dark:text-slate-300">{selectedListing.inspection.usability_note}</p>
              </div>
            )}
          </div>

          {/* Right Column: Price, Seller, Consistency, Chat */}
          <div className="lg:col-span-5 space-y-6">
            {/* Price Card */}
            {pricing && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-6 card-hover">
                <h3 className="font-semibold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-indigo-600" />
                  Fair Price Recommendation
                </h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Min Price</p>
                      <p className="font-semibold text-slate-900 dark:text-white">{formatPrice(pricing.min_price)}</p>
                    </div>
                    <div className="text-center p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl border border-indigo-200/50 dark:border-indigo-800/50">
                      <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mb-1">Recommended</p>
                      <p className="font-bold text-indigo-600 dark:text-indigo-400 text-lg">{formatPrice(pricing.recommended_price)}</p>
                    </div>
                    <div className="text-center p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Max Price</p>
                      <p className="font-semibold text-slate-900 dark:text-white">{formatPrice(pricing.max_price)}</p>
                    </div>
                  </div>
                  {/* Visual Price Range Slider */}
                  <div className="relative h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-full" style={{ left: '0%', right: '0%' }} />
                    <div className="absolute top-1/2 left-0 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-indigo-500 shadow-lg" style={{ left: '50%' }} />
                    <div className="absolute top-1/2 right-0 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white border-2 border-indigo-500 shadow-lg" style={{ left: '50%' }} />
                  </div>
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{formatPrice(pricing.min_price)}</span>
                    <span>{formatPrice(pricing.max_price)}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                    Based on {pricing.severity} condition ({Math.round(pricing.depreciation_multiplier * 100)}% of original {formatPrice(pricing.base_price)})
                  </p>
                </div>
              </div>
            )}

            {/* Seller Trust Card */}
            {seller && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-6 card-hover">
                <h3 className="font-semibold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-600" />
                  Seller Trust Score
                </h3>
                <div className="text-center mb-6">
                  {/* Radial Trust Meter */}
                  <div className="relative w-32 h-32 mx-auto">
                    <svg className="w-full h-full -rotate-90">
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        fill="none"
                        stroke="#e2e8f0"
                        strokeWidth="8"
                        className="dark:stroke-slate-700"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        fill="none"
                        stroke="url(#trust-gradient)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={352 * (trustScore / 100)}
                        strokeDashoffset={352 * (1 - trustScore / 100)}
                        className="transition-all duration-1000"
                        style={{ filter: 'drop-shadow(0 4px 8px rgba(79, 70, 229, 0.3))' }}
                      />
                      <defs>
                        <linearGradient id="trust-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#4f46e5" />
                          <stop offset="50%" stopColor="#06b6d4" />
                          <stop offset="100%" stopColor="#10b981" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <p className="text-3xl font-bold text-slate-900 dark:text-white">{trustScore}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">/100</p>
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-400 capitalize">{seller.reliability_tier.toLowerCase()} Tier</p>
                </div>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-600 dark:text-slate-400">Trust Score</span>
                    <span className="font-bold text-slate-900 dark:text-white">{seller.trust_score}/100</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-600 dark:text-slate-400">Total Listings</span>
                    <span className="font-medium text-slate-900 dark:text-white">{seller.past_listings}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-600 dark:text-slate-400">Disclosure Accuracy</span>
                    <span className="font-medium text-slate-900 dark:text-white">{seller.accuracy_rate_pct}%</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-slate-600 dark:text-slate-400">Disputes Filed</span>
                    <span className="font-medium text-slate-900 dark:text-white">{seller.disputes}</span>
                  </div>
                </div>
                <p className="mt-5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{seller.summary}</p>
              </div>
            )}

            {/* Multi-Angle Consistency Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-6 card-hover">
              <h3 className="font-semibold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
                <Eye className="w-5 h-5 text-indigo-600" />
                Multi-Angle Consistency
              </h3>
              <div className="flex items-center gap-4 mb-5">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${consistency.consistency_verified ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-rose-100 dark:bg-rose-900/30'}`}>
                  {consistency.consistency_verified ? (
                    <CheckCircle className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertCircle className="w-6 h-6 text-rose-600 dark:text-rose-400" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">Angle Consistency</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {consistency.consistency_verified ? 'Consistent' : 'Inconsistent'}
                  </p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">Angles Detected</span>
                  <span className="font-medium text-slate-900 dark:text-white">{consistency.angles_detected.length}/3</span>
                </div>
                {consistency.angles_detected.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {consistency.angles_detected.map((a, i) => (
                      <span key={i} className="px-2.5 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 border border-blue-200/50 dark:border-blue-800/50 rounded-xl text-xs font-medium">
                        {ANGLE_LABELS[a] || a}
                      </span>
                    ))}
                  </div>
                )}
                {consistency.missing_angles.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {consistency.missing_angles.map((a, i) => (
                      <span key={i} className="px-2.5 py-1 bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 border border-amber-200/50 dark:border-amber-800/50 rounded-xl text-xs font-medium">
                        Missing: {ANGLE_LABELS[a] || a}
                      </span>
                    ))}
                  </div>
                )}
                <div className="pt-4 border-t border-slate-200/50 dark:border-slate-700/50">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">AI Analysis</p>
                  <p className="text-sm text-slate-700 dark:text-slate-300">{consistency.consistency_note}</p>
                </div>
              </div>
            </div>

            {/* Repair Cost Matrix Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-6 card-hover">
              <h3 className="font-semibold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-indigo-600" />
                Repair Cost & Usability Matrix
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center text-sm mb-2">
                  <span className="text-slate-600 dark:text-slate-400">Total Estimated Repair</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {formatPrice(repairMatrix.total_estimated_repair_min)} — {formatPrice(repairMatrix.total_estimated_repair_max)}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200/50 dark:border-slate-700/50">
                        <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">Defect</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">Impact</th>
                        <th className="px-3 py-2 text-right text-xs font-semibold text-slate-500 dark:text-slate-400">Min</th>
                        <th className="px-3 py-2 text-right text-xs font-semibold text-slate-500 dark:text-slate-400">Max</th>
                      </tr>
                    </thead>
                    <tbody>
                      {repairMatrix.repair_matrix.length > 0 ? (
                        repairMatrix.repair_matrix.map((item, i) => (
                          <tr key={i} className="border-b border-slate-100/50 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="px-3 py-3 text-slate-700 dark:text-slate-300">{item.defect}</td>
                            <td className="px-3 py-3 text-slate-700 dark:text-slate-300">
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                item.impact === 'Critical Functional Risk' || item.impact === 'high' ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400' :
                                item.impact === 'Moderate Impact' || item.impact === 'medium' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' :
                                'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                              }`}>
                                {item.impact}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-slate-700 dark:text-slate-300 text-right font-medium">{formatPrice(item.min_cost)}</td>
                            <td className="px-3 py-3 text-slate-700 dark:text-slate-300 text-right font-medium">{formatPrice(item.max_cost)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" className="px-3 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                            No defects detected
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Ask TrustLens AI Chat */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 overflow-hidden card-hover">
              <div className="p-4 border-b border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between">
                <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-indigo-600" />
                  Ask TrustLens AI
                </h3>
                <button
                  onClick={() => setChatOpen(!chatOpen)}
                  className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  {chatOpen ? '−' : '+'}
                </button>
              </div>

              {chatOpen && (
                <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto">
                  {/* Quick Questions */}
                  <div className="flex flex-wrap gap-2">
                    {QUICK_QUESTIONS.map((q, i) => (
                      <button
                        key={i}
                        onClick={() => handleQuickQuestion(q)}
                        disabled={sending}
                        className="px-3 py-1.5 text-xs bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200/50 dark:border-indigo-800/50 rounded-full hover:bg-indigo-100 dark:hover:bg-indigo-900/30 transition-colors disabled:opacity-50"
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  {/* Messages */}
                  <div className="space-y-3 max-h-[300px] overflow-y-auto">
                    {messages.length === 0 && (
                      <p className="text-sm text-slate-500 dark:text-slate-500 text-center py-4">
                        Ask a question about this listing...
                      </p>
                    )}
                    {messages.map((msg, i) => {
                      const isUser = msg.role === 'user'
                      return (
                        <div key={i} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl ${
                            isUser
                              ? 'bg-indigo-600 text-white rounded-br-none'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-bl-none'
                          }`}>
                            <p className="text-sm leading-relaxed">{msg.content}</p>
                          </div>
                        </div>
                      )
                    })}
                    {sending && (
                      <div className="flex justify-start">
                        <div className="max-w-[80%] px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 rounded-bl-none">
                          <div className="flex gap-1 py-1">
                            <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Input Form */}
                  <form onSubmit={handleSend} className="flex gap-2">
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      placeholder="Ask about this listing..."
                      className="flex-1 px-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm transition-colors"
                      disabled={sending}
                    />
                    <button
                      type="submit"
                      disabled={!inputValue.trim() || sending}
                      className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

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