import { useState, useEffect } from 'react'
import { 
  ChevronDown, Shield, Eye, DollarSign, Users, MessageSquare, 
  Send, Zap, CheckCircle, AlertCircle, Info, Star, Package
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
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I couldn\'t process that question.' }])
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
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I couldn\'t process that question.' }])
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
  const imageUrl = selectedListing.image_path ? 'http://localhost:8000' + selectedListing.image_path : null
  const proofOfPossession = selectedListing.inspection?.proof_of_possession || {
    expected_code: '',
    detected_text: '',
    verified: false,
    note: 'No session code provided'
  }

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

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Buyer View</h1>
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
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              {imageUrl ? (
                <img src={imageUrl} alt={selectedListing.product_name} className="w-full h-80 object-cover" />
              ) : (
                <div className="w-full h-80 flex items-center justify-center bg-gray-100 dark:bg-gray-700">
                  <Package className="w-16 h-16 text-gray-400" />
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
          </div>
        </div>
      </div>
    </div>
  )
}