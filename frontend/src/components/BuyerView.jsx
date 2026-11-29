import { useState, useEffect } from 'react'
import InspectionCertificate from './InspectionCertificate'
import { 
  ChevronDown, Shield, Eye, DollarSign, Users, MessageSquare, 
  Send, Zap, CheckCircle, AlertCircle, Info, Star, Package, AlertTriangle, Image as ImageIcon, Download
} from 'lucide-react'


const QUICK_QUESTIONS = [
  "Does the damage affect daily use?",
  "Is this price fair?",
  "Can I trust this seller?"
]

const SEVERITY_CONFIG = {
  'None / Like New': { color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200', icon: CheckCircle, label: 'Like New' },
  'Minor Cosmetic': { color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200', icon: Info, label: 'Minor' },
  'Moderate Damage': { color: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200', icon: AlertCircle, label: 'Moderate' },
  'Functional Risk': { color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200', icon: AlertCircle, label: 'Risk' }
}

const FRAUD_CONFIG = {
  'Authentic': { color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200', icon: CheckCircle },
  'Suspicious': { color: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200', icon: AlertCircle },
  'Flagged Duplicate': { color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200', icon: AlertCircle }
}

const TIER_CONFIG = {
  'Excellent': { color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200', icon: Star },
  'Good': { color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200', icon: CheckCircle },
  'Fair': { color: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200', icon: AlertCircle },
  'Poor': { color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200', icon: AlertCircle }
}

const ANGLE_LABELS = {
  front: 'Front View',
  back: 'Back View',
  sides_ports: 'Sides / Ports'
}

function getConfig(config, key, fallback) {
  return config[key] || fallback
}

export default function BuyerView() {
  const [listings, setListings] = useState([])
  const [selectedListingId, setSelectedListingId] = useState(null)
  const [selectedListing, setSelectedListing] = useState(null)
  const [loading, setLoading] = useState(true)
  const [chatOpen, setChatOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [sending, setSending] = useState(false)
  const [viewMode, setViewMode] = useState('gallery')
  const [activeImage, setActiveImage] = useState(null)
  const [showCertificate, setShowCertificate] = useState(false)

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
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4 flex items-center justify-center">
        <div className="text-center">
          <Zap className="w-12 h-12 text-primary-600 mx-auto animate-spin mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Loading listings...</p>
        </div>
      </div>
    )
  }

  if (!selectedListing) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <Shield className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">No Listings Yet</h2>
          <p className="text-gray-600 dark:text-gray-400">Create your first listing from the Seller Upload tab</p>
        </div>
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

  const severityConfig = getConfig(SEVERITY_CONFIG, severity, { color: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200', icon: Info, label: severity })
  const fraudConfig = getConfig(FRAUD_CONFIG, fraudStatus, { color: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200', icon: Info })
  const tierConfig = getConfig(TIER_CONFIG, seller?.reliability_tier, { color: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200', icon: Info })

  const SeverityIcon = severityConfig.icon
  const FraudIcon = fraudConfig.icon
  const TierIcon = tierConfig.icon

  const badgeFraudClass = 'flex items-center gap-2 px-4 py-2 rounded-lg ' + fraudConfig.color
  const badgeSeverityClass = 'flex items-center gap-2 px-4 py-2 rounded-lg ' + severityConfig.color
  const tierCircleClass = 'inline-flex items-center justify-center w-20 h-20 rounded-full ' + tierConfig.color

  const ownershipConfig = proofOfPossession.verified
    ? { color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200', label: 'Physical Ownership Verified' }
    : { color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200', label: 'Unverified Ownership' }
  const badgeOwnershipClass = 'flex items-center gap-2 px-4 py-2 rounded-lg ' + ownershipConfig.color

  const consistencyConfig = consistency.consistency_verified
    ? { color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200', label: 'Consistent' }
    : { color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200', label: 'Inconsistent' }

  const angleList = Object.keys(imageUrls).map(angle => ({
    id: angle,
    label: ANGLE_LABELS[angle] || angle,
    url: 'http://localhost:8000' + imageUrls[angle]
  }))

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-amber-600" />
            Buyer View
          </h1>
          <div className="relative">
            <select
              value={selectedListingId}
              onChange={(e) => setSelectedListingId(e.target.value)}
              className="appearance-none px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent cursor-pointer"
            >
              {listings.map(l => (
                <option key={l.listing_id} value={l.listing_id}>
                  {l.product_name} — ${l.recommended_price} ({l.severity})
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
          </div>
          <button
            onClick={() => setShowCertificate(true)}
            disabled={!selectedListing}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Download Certificate
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Column: Multi-Angle Gallery */}
          <div className="lg:col-span-2 space-y-6">
            <div className="relative group">
              {viewMode === 'gallery' ? (
                <div className="grid grid-cols-2 gap-2 mb-4">
                  {angleList.map((img, idx) => (
                    <div key={img.id} className="aspect-square bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden cursor-pointer hover:scale-105 transition-transform" onClick={() => { setActiveImage(img.url); setViewMode('single') }}>
                      <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                      <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/50 to-transparent p-2">
                        <span className="text-xs font-medium text-white">{img.label}</span>
                      </div>
                    </div>
                  ))}
                  {angleList.length < 3 && (
                    <div className="aspect-square bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                      <ImageIcon className="w-8 h-8 text-gray-400" />
                      <span className="text-xs text-gray-500">Not uploaded</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <button
                    onClick={() => setViewMode('gallery')}
                    className="mb-4 text-sm text-primary-600 hover:text-primary-700"
                  >
                    ← Back to Gallery
                  </button>
                  <div className="w-full max-w-md aspect-video bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden relative">
                    <img src={activeImage} alt="Selected image" className="w-full h-full object-cover" />
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <div className={badgeFraudClass}>
                <FraudIcon className="w-5 h-5" />
                <span className="font-medium">Authenticity: {fraudStatus}</span>
              </div>
              <div className={badgeSeverityClass}>
                <SeverityIcon className="w-5 h-5" />
                <span className="font-medium">Condition: {severityConfig.label}</span>
              </div>
              {selectedListing.fraud_analysis?.exif_present !== undefined && (
                <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                  <Info className="w-5 h-5" />
                  <span className="font-medium text-sm">
                    EXIF: {selectedListing.fraud_analysis.exif_present ? 'Present' : 'Missing'}
                  </span>
                </div>
              )}
              <div className={badgeOwnershipClass}>
                <Shield className="w-5 h-5" />
                <span className="font-medium">Ownership: {proofOfPossession.verified ? 'Verified' : 'Unverified'}</span>
              </div>
              <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${refurbishedGrade.grade === 'A' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : refurbishedGrade.grade === 'B' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200'}`}>
                <Star className="w-5 h-5" />
                <span className="font-medium">Refurbished: Grade {refurbishedGrade.grade}</span>
              </div>
            </div>

            {summary && (
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-primary-600" />
                  AI Summary
                </h3>
                <p className="text-gray-700 dark:text-gray-300 mb-4">{summary.buyer_explanation}</p>
                {summary.highlights && summary.highlights.length > 0 && (
                  <ul className="space-y-2">
                    {summary.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-3 text-gray-600 dark:text-gray-400">
                        <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {defects.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-600" />
                  Detected Defects
                </h3>
                <div className="flex flex-wrap gap-2">
                  {defects.map((d, i) => (
                    <span key={i} className="px-3 py-1 bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 rounded-full text-sm font-medium">
                      {d}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
                  {selectedListing.inspection?.usability_note}
                </p>
              </div>
            )}

            {defects.length === 0 && selectedListing.inspection?.usability_note && (
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  Usability
                </h3>
                <p className="text-gray-700 dark:text-gray-300">{selectedListing.inspection.usability_note}</p>
              </div>
            )}
          </div>

          {/* Right Column: Price, Seller, Consistency, Chat */}
          <div className="space-y-6">
            {pricing && (
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-primary-600" />
                  Fair Price Recommendation
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Min Price</span>
                    <span className="font-medium text-gray-900 dark:text-white">${pricing.min_price.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Recommended</span>
                    <span className="font-semibold text-primary-600 dark:text-primary-400">${pricing.recommended_price.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Max Price</span>
                    <span className="font-medium text-gray-900 dark:text-white">${pricing.max_price.toFixed(2)}</span>
                  </div>
                  <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                    <div className="flex justify-between text-xs text-gray-500 dark:text-gray-500 mb-1">
                      <span>${pricing.min_price.toFixed(2)}</span>
                      <span>${pricing.max_price.toFixed(2)}</span>
                    </div>
                    <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div className="h-full bg-primary-600 rounded-full transition-all duration-500" style={{ width: '100%' }} />
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-500">
                    Based on {pricing.severity} condition ({pricing.depreciation_multiplier * 100}% of original ${pricing.base_price.toFixed(2)})
                  </p>
                </div>
              </div>
            )}

            {seller && (
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary-600" />
                  Seller Trust Score
                </h3>
                <div className="text-center mb-4">
                  <div className={tierCircleClass}>
                    <TierIcon className="w-10 h-10" />
                  </div>
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{seller.reliability_tier} Tier</p>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Trust Score</span>
                    <span className="font-bold text-gray-900 dark:text-white">{seller.trust_score}/100</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Listings</span>
                    <span className="font-medium text-gray-900 dark:text-white">{seller.past_listings}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Disclosure Accuracy</span>
                    <span className="font-medium text-gray-900 dark:text-white">{seller.accuracy_rate_pct}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Disputes</span>
                    <span className="font-medium text-gray-900 dark:text-white">{seller.disputes}</span>
                  </div>
                </div>
                <p className="mt-4 text-xs text-gray-500 dark:text-gray-500">{seller.summary}</p>
              </div>
            )}

            {/* Multi-Angle Consistency Card */}
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Eye className="w-5 h-5 text-primary-600" />
                Multi-Angle Consistency
              </h3>
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${consistencyConfig.color}`}>
                  <CheckCircle className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">Angle Consistency</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{consistencyConfig.label}</p>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Angles Detected</span>
                  <span className="font-medium text-gray-900 dark:text-white">{consistency.angles_detected.length}/3</span>
                </div>
                {consistency.angles_detected.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {consistency.angles_detected.map((a, i) => (
                      <span key={i} className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 rounded-full text-xs font-medium">
                        {ANGLE_LABELS[a] || a}
                      </span>
                    ))}
                  </div>
                )}
                {consistency.missing_angles.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {consistency.missing_angles.map((a, i) => (
                      <span key={i} className="px-2 py-1 bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 rounded-full text-xs font-medium">
                        Missing: {ANGLE_LABELS[a] || a}
                      </span>
                    ))}
                  </div>
                )}
                <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
                  <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">AI Analysis</p>
                  <p className="text-sm text-gray-700 dark:text-gray-300">{consistency.consistency_note}</p>
                </div>
              </div>
            </div>

            {/* Repair Cost Matrix Card */}
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-primary-600" />
                Repair Cost & Usability Matrix
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600 dark:text-gray-400">Total Estimated Repair</span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    ${repairMatrix.total_estimated_repair_min} — ${repairMatrix.total_estimated_repair_max}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-700">
                        <th className="px-2 py-2 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">Defect</th>
                        <th className="px-2 py-2 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">Usability Impact</th>
                        <th className="px-2 py-2 text-right text-xs font-semibold text-gray-500 dark:text-gray-400">Min Cost</th>
                        <th className="px-2 py-2 text-right text-xs font-semibold text-gray-500 dark:text-gray-400">Max Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {repairMatrix.repair_matrix.length > 0 ? (
                        repairMatrix.repair_matrix.map((item, i) => (
                          <tr key={i} className="border-b border-gray-100 dark:border-gray-700">
                            <td className="px-2 py-2 text-sm text-gray-700 dark:text-gray-300">{item.defect}</td>
                            <td className="px-2 py-2 text-sm text-gray-700 dark:text-gray-300 capitalize">{item.impact}</td>
                            <td className="px-2 py-2 text-sm text-gray-700 dark:text-gray-300 text-right">${item.min_cost}</td>
                            <td className="px-2 py-2 text-sm text-gray-700 dark:text-gray-300 text-right">${item.max_cost}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" className="px-2 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
                            No defects detected
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-primary-600" />
                  Ask TrustLens AI
                </h3>
                <button
                  onClick={() => setChatOpen(!chatOpen)}
                  className="p-1 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  {chatOpen ? '−' : '+'}
                </button>
              </div>

              {chatOpen && (
                <div className="p-4 space-y-4 max-h-96 overflow-y-auto">
                  <div className="flex flex-wrap gap-2">
                    {QUICK_QUESTIONS.map((q, i) => (
                      <button
                        key={i}
                        onClick={() => handleQuickQuestion(q)}
                        disabled={sending}
                        className="px-3 py-1.5 text-xs bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full hover:bg-primary-100 dark:hover:bg-primary-900/50 transition-colors disabled:opacity-50"
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-3 max-h-60 overflow-y-auto">
                    {messages.length === 0 && (
                      <p className="text-sm text-gray-500 dark:text-gray-500 text-center py-4">
                        Ask a question about this listing...
                      </p>
                    )}
                    {messages.map((msg, i) => {
                      const isUser = msg.role === 'user'
                      const flexClass = isUser ? 'flex justify-end' : 'flex justify-start'
                      const msgClass = isUser ? 'max-w-[80%] px-4 py-2 rounded-2xl bg-primary-600 text-white rounded-br-none' : 'max-w-[80%] px-4 py-2 rounded-2xl bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-none'
                      return (
                        <div key={i} className={flexClass}>
                          <div className={msgClass}>
                            <p className="text-sm">{msg.content}</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <form onSubmit={handleSend} className="flex gap-2">
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      placeholder="Ask about this listing..."
                      className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                      disabled={sending}
                    />
                    <button
                      type="submit"
                      disabled={!inputValue.trim() || sending}
                      className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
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

      {showCertificate && selectedListing && (
        <InspectionCertificate
          listing={selectedListing}
          onClose={() => setShowCertificate(false)}
        />
      )}
    </div>
  )
}