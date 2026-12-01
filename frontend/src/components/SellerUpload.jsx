import { useState, useEffect } from 'react'
import { API_BASE_URL } from '../config'
import {
  Upload, Package, DollarSign, ArrowRight, CheckCircle, Loader2,
  Shield, AlertTriangle, Eye, MessageSquare, Image as ImageIcon,
  X, RefreshCw, Layers, Ticket, Sparkles
} from 'lucide-react'

const PIPELINE_STEPS = [
  { id: 'fraud', label: 'Fraud & Proof-of-Possession', icon: Shield, desc: 'EXIF metadata, perceptual hash duplicate check & sticky-note verification' },
  { id: 'consistency', label: 'Multi-Angle Consistency', icon: Layers, desc: 'Cross-checking Front, Back & Sides/Ports for color and model match' },
  { id: 'inspector', label: 'Visual Inspector', icon: Eye, desc: 'Detecting scratches, cracks, dents & functional usability impact' },
  { id: 'pricing', label: 'Pricing, Repair Matrix & Trust', icon: DollarSign, desc: 'Computing Grade A–C valuation, repair cost range & seller trust score' },
  { id: 'concierge', label: 'Concierge Summary', icon: MessageSquare, desc: 'Generating plain-English buyer report & SHA-256 verification seal' }
]

const ANGLE_CONFIG = {
  front: { label: 'Front View', icon: Eye, desc: 'Primary face & screen condition', requiredHint: 'Recommended' },
  back: { label: 'Back View', icon: ImageIcon, desc: 'Rear housing & camera lenses', requiredHint: 'Optional' },
  sides_ports: { label: 'Sides / Ports', icon: Layers, desc: 'Edges, buttons & charging ports', requiredHint: 'Optional' }
}

const SEVERITY_BADGES = {
  'None / Like New': { class: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Like New', icon: CheckCircle },
  'Minor Cosmetic': { class: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Minor Cosmetic', icon: AlertTriangle },
  'Moderate Damage': { class: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Moderate Damage', icon: AlertTriangle },
  'Functional Risk': { class: 'bg-rose-50 text-rose-700 border-rose-200', label: 'Functional Risk', icon: AlertTriangle },
}

const FRAUD_BADGES = {
  'Authentic': { class: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Authentic', icon: CheckCircle },
  'Suspicious': { class: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Suspicious', icon: AlertTriangle },
  'Flagged Duplicate': { class: 'bg-rose-50 text-rose-700 border-rose-200', label: 'Flagged Duplicate', icon: AlertTriangle },
}

const GRADE_BADGES = {
  'A': { class: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Grade A', desc: 'Excellent' },
  'B': { class: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Grade B', desc: 'Good' },
  'C': { class: 'bg-rose-50 text-rose-700 border-rose-200', label: 'Grade C', desc: 'Fair' },
}

export default function SellerUpload({ onAnalysisComplete, defaultSellerId }) {
  const [formData, setFormData] = useState({
    product_name: '',
    category: 'Electronics',
    base_price: '',
    seller_id: defaultSellerId || 'seller_1'
  })
  const [images, setImages] = useState({ front: null, back: null, sides_ports: null })
  const [previews, setPreviews] = useState({ front: null, back: null, sides_ports: null })
  const [dragActive, setDragActive] = useState({ front: false, back: false, sides_ports: false })
  const [sellers, setSellers] = useState([])
  const [sessionCode, setSessionCode] = useState(null)
  const [sessionCodeError, setSessionCodeError] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/sellers`)
      .then(r => r.json())
      .then(data => {
        const list = Object.entries(data.sellers || {}).map(([id, s]) => ({
          seller_id: s.seller_id || id,
          ...s
        }))
        setSellers(list)
      })
      .catch(() => setSellers([
        { seller_id: 'seller_1', name: 'TechRenew Store', trust_score: 94 },
        { seller_id: 'seller_2', name: 'GadgetHub Resale', trust_score: 72 },
        { seller_id: 'seller_3', name: 'QuickFlip Deals', trust_score: 41 }
      ]))
  }, [])

  const fetchSessionCode = () => {
    setSessionCodeError(null)
    fetch(`${API_BASE_URL}/api/session-code`)
      .then(r => r.json())
      .then(data => setSessionCode(data.session_code))
      .catch(err => setSessionCodeError(err.message))
  }

  useEffect(() => {
    fetchSessionCode()
  }, [])

  useEffect(() => {
    if (!isAnalyzing) return
    const interval = setInterval(() => {
      setCurrentStep(prev => (prev >= PIPELINE_STEPS.length - 1 ? prev : prev + 1))
    }, 1800)
    return () => clearInterval(interval)
  }, [isAnalyzing])

  const handleDrag = (angle, e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(prev => ({ ...prev, [angle]: true }))
    } else {
      setDragActive(prev => ({ ...prev, [angle]: false }))
    }
  }

  const handleDrop = (angle, e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(prev => ({ ...prev, [angle]: false }))
    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith('image/')) {
      setImages(prev => ({ ...prev, [angle]: file }))
      setPreviews(prev => ({ ...prev, [angle]: URL.createObjectURL(file) }))
    }
  }

  const handleFileChange = (angle, e) => {
    const file = e.target.files[0]
    if (file && file.type.startsWith('image/')) {
      setImages(prev => ({ ...prev, [angle]: file }))
      setPreviews(prev => ({ ...prev, [angle]: URL.createObjectURL(file) }))
    }
  }

  const removeImage = (angle) => {
    setImages(prev => ({ ...prev, [angle]: null }))
    setPreviews(prev => ({ ...prev, [angle]: null }))
  }

  const hasAnyImage = () => Boolean(images.front || images.back || images.sides_ports)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setResult(null)

    if (!hasAnyImage()) {
      setError('Please upload at least one product image')
      return
    }
    if (!formData.product_name.trim()) {
      setError('Please enter a product name')
      return
    }
    if (!formData.base_price || parseFloat(formData.base_price) <= 0) {
      setError('Please enter a valid original price')
      return
    }

    setIsAnalyzing(true)
    setCurrentStep(0)

    const fd = new FormData()
    if (images.front) fd.append('front_image', images.front)
    if (images.back) fd.append('back_image', images.back)
    if (images.sides_ports) fd.append('sides_image', images.sides_ports)
    fd.append('product_name', formData.product_name)
    fd.append('category', formData.category)
    fd.append('base_price', formData.base_price)
    fd.append('seller_id', formData.seller_id)
    if (sessionCode) fd.append('session_code', sessionCode)

    try {
      const resp = await fetch(`${API_BASE_URL}/api/analyze`, {
        method: 'POST',
        body: fd
      })
      const data = await resp.json()
      if (!resp.ok) throw new Error(data.detail || 'Analysis failed')

      setCurrentStep(PIPELINE_STEPS.length - 1)
      setResult(data.listing)
      setIsAnalyzing(false)
      window.dispatchEvent(new CustomEvent('app-toast', {
        detail: { message: 'AI verification complete!', type: 'success' }
      }))
    } catch (err) {
      setIsAnalyzing(false)
      setError(err.message)
      window.dispatchEvent(new CustomEvent('app-toast', {
        detail: { message: err.message, type: 'error' }
      }))
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  if (result) {
    const severity = result.inspection?.severity || 'Unknown'
    const fraudStatus = result.fraud_analysis?.fraud_status || 'Unknown'
    const grade = result.refurbished_grade?.grade || 'B'
    const pricing = result.pricing_trust?.fair_price_range

    const severityBadge = SEVERITY_BADGES[severity] || { class: 'bg-slate-100 text-slate-800 border-slate-200', label: severity, icon: AlertTriangle }
    const fraudBadge = FRAUD_BADGES[fraudStatus] || { class: 'bg-slate-100 text-slate-800 border-slate-200', label: fraudStatus, icon: AlertTriangle }
    const gradeBadge = GRADE_BADGES[grade] || { class: 'bg-amber-50 text-amber-700 border-amber-200', label: `Grade ${grade}`, desc: 'Good' }

    const SeverityIcon = severityBadge.icon
    const FraudIcon = fraudBadge.icon

    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
        <div className="bg-white border border-slate-200/80 shadow-sm rounded-2xl p-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-7 h-7 text-emerald-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Listing Verified & Published</h2>
          <p className="text-sm text-slate-500 mt-1">
            All 5 AI agents completed inspection. Certificate ID:{' '}
            <span className="font-mono font-semibold text-slate-700">{result.listing_id}</span>
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${severityBadge.class}`}>
                <SeverityIcon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Condition</p>
                <p className="font-semibold text-slate-900 text-sm">{severityBadge.label}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${fraudBadge.class}`}>
                <FraudIcon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Authenticity</p>
                <p className="font-semibold text-slate-900 text-sm">{fraudBadge.label}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center font-bold ${gradeBadge.class}`}>
                {grade}
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Refurbished Tier</p>
                <p className="font-semibold text-slate-900 text-sm">{gradeBadge.label}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Fair Price</p>
                <p className="font-semibold text-slate-900 text-sm">
                  {pricing?.recommended_price != null
                    ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(pricing.recommended_price)
                    : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <button
            onClick={() => {
              setResult(null)
              setImages({ front: null, back: null, sides_ports: null })
              setPreviews({ front: null, back: null, sides_ports: null })
              setFormData({ product_name: '', category: 'Electronics', base_price: '', seller_id: defaultSellerId || 'seller_1' })
              setCurrentStep(0)
              fetchSessionCode()
            }}
            className="px-6 py-3 bg-white text-slate-800 border border-slate-200 rounded-xl font-semibold text-sm hover:bg-slate-50 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Package className="w-4 h-4" />
            Verify Another Listing
          </button>
          <button
            onClick={() => onAnalysisComplete?.(result.listing_id)}
            className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-semibold text-sm hover:bg-indigo-700 transition-all shadow-sm cursor-pointer flex items-center justify-center gap-2"
          >
            View in Buyer Marketplace
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    )
  }

  if (sellers.length === 0 && !isAnalyzing) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        {[1, 2, 3].map(i => (
          <div key={i} className="bg-white rounded-2xl border border-slate-200/80 p-6">
            <div className="skeleton h-4 w-1/4 rounded mb-4" />
            <div className="skeleton h-4 w-full rounded" />
            <div className="skeleton h-4 w-2/3 rounded mt-2" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Ticket-Style Proof-of-Possession Session Code Banner */}
      <div className="relative bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-cyan-500 to-emerald-500" />
        <div className="p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-center flex-shrink-0">
              <Ticket className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 dark:text-white">Proof-of-Possession Ticket</h3>
                <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  Sticky-Note Check
                </span>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-lg">
                Write this 4-character session code on a sticky note next to your item before taking the photo to prove physical ownership.
              </p>
              {sessionCodeError && (
                <p className="text-xs text-rose-600 mt-1.5">{sessionCodeError}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 md:border-l md:border-dashed md:border-slate-200 dark:md:border-slate-700 md:pl-6">
            <div className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white font-mono font-bold text-2xl tracking-[0.25em] select-all shadow-sm border border-slate-700">
              {sessionCode || '----'}
            </div>
            <button
              type="button"
              onClick={fetchSessionCode}
              disabled={isAnalyzing}
              className="px-3.5 py-2.5 text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl border border-slate-200 dark:border-slate-700 disabled:opacity-50 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Regenerate
            </button>
          </div>
        </div>
      </div>

      {/* Animated Vertical AI Agent Pipeline Stepper */}
      {isAnalyzing && (
        <div className="bg-white border border-slate-200/80 shadow-sm rounded-2xl p-6 sm:p-8 animate-slide-up">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
              <h3 className="font-bold text-slate-900">Running 5-Agent Verification Pipeline</h3>
            </div>
            <span className="text-xs font-mono font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
              Step {currentStep + 1} / {PIPELINE_STEPS.length}
            </span>
          </div>

          <div className="space-y-4">
            {PIPELINE_STEPS.map((step, idx) => {
              const Icon = step.icon
              const isDone = idx < currentStep
              const isActive = idx === currentStep
              return (
                <div key={step.id} className="flex items-start gap-4 relative">
                  {idx < PIPELINE_STEPS.length - 1 && (
                    <div
                      className={`absolute left-5 top-10 w-0.5 h-6 transition-colors ${
                        isDone ? 'bg-emerald-500' : 'bg-slate-200'
                      }`}
                    />
                  )}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border transition-all ${
                    isDone
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                      : isActive
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm ring-4 ring-indigo-100'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}>
                    {isDone ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : isActive ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                  </div>
                  <div className="flex-1 pt-0.5">
                    <div className="flex items-center justify-between">
                      <p className={`text-sm font-semibold ${
                        isDone ? 'text-emerald-700' : isActive ? 'text-indigo-700' : 'text-slate-400'
                      }`}>
                        {step.label}
                      </p>
                      <span className="text-[11px] font-medium">
                        {isDone ? (
                          <span className="text-emerald-600">Completed</span>
                        ) : isActive ? (
                          <span className="text-indigo-600">Analyzing...</span>
                        ) : (
                          <span className="text-slate-400">Queued</span>
                        )}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{step.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Upload Form */}
      {!isAnalyzing && (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Multi-Angle Dropzones */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Multi-Angle Product Photos
              </h3>
              <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
                {Object.values(images).filter(Boolean).length} / 3 uploaded
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
              Upload at least one photo. Adding Back and Sides/Ports enables full cross-angle consistency verification.
            </p>

            <div className="grid gap-4 md:grid-cols-3">
              {Object.keys(ANGLE_CONFIG).map((angle) => {
                const config = ANGLE_CONFIG[angle]
                const isActive = dragActive[angle]
                const preview = previews[angle]
                const AngleIcon = config.icon

                return (
                  <div key={angle} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-semibold text-slate-800">{config.label}</label>
                      <span className="text-[11px] font-medium text-slate-400">{config.requiredHint}</span>
                    </div>
                    <div
                      className={`group border-2 border-dashed rounded-2xl p-5 text-center transition-all duration-200 cursor-pointer relative min-h-[210px] flex flex-col items-center justify-center ${
                        isActive
                          ? 'border-indigo-500 bg-indigo-50/70 scale-[1.01]'
                          : 'border-slate-200 hover:border-indigo-400 hover:bg-slate-50/80'
                      }`}
                      onDragEnter={(e) => handleDrag(angle, e)}
                      onDragLeave={(e) => handleDrag(angle, e)}
                      onDragOver={(e) => handleDrag(angle, e)}
                      onDrop={(e) => handleDrop(angle, e)}
                      onClick={() => !preview && document.getElementById(`image-upload-${angle}`).click()}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileChange(angle, e)}
                        className="hidden"
                        id={`image-upload-${angle}`}
                        disabled={isAnalyzing}
                      />
                      {preview ? (
                        <div className="relative w-full">
                          <img
                            src={preview}
                            alt={config.label}
                            className="rounded-xl shadow-sm h-44 object-cover w-full"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              removeImage(angle)
                            }}
                            className="absolute top-2 right-2 p-1.5 bg-slate-900/80 text-white rounded-full hover:bg-rose-600 transition-colors cursor-pointer"
                            aria-label={`Remove ${config.label}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="w-11 h-11 rounded-xl bg-slate-100 group-hover:bg-indigo-50 flex items-center justify-center mb-3 transition-colors">
                            <AngleIcon className="h-5 w-5 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                          </div>
                          <p className="text-xs font-semibold text-slate-700">{config.desc}</p>
                          <p className="text-[11px] text-slate-400 mt-1 mb-3">Drag & drop or click</p>
                          <span className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold group-hover:border-indigo-300 group-hover:text-indigo-600 transition-colors">
                            Choose File
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Product Details */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 space-y-5">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Listing Metadata
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Product Name *</label>
                <input
                  type="text"
                  name="product_name"
                  value={formData.product_name}
                  onChange={handleChange}
                  placeholder="e.g., iPhone 14 Pro Max 256GB"
                  className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Category</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                >
                  <option value="Electronics">Electronics</option>
                  <option value="Fashion">Fashion</option>
                  <option value="Home & Garden">Home & Garden</option>
                  <option value="Sports">Sports</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Original Retail Price (₹) *</label>
                <input
                  type="number"
                  name="base_price"
                  value={formData.base_price}
                  onChange={handleChange}
                  placeholder="50000"
                  step="0.01"
                  min="0.01"
                  className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Seller Account *</label>
                <select
                  name="seller_id"
                  value={formData.seller_id}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                >
                  {sellers.map(s => (
                    <option key={s.seller_id} value={s.seller_id}>
                      {s.name} (Trust: {s.trust_score}/100)
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-rose-700 text-sm flex items-center gap-3 animate-fade-in">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isAnalyzing || !hasAnyImage()}
            className="w-full py-3.5 px-6 bg-indigo-600 text-white rounded-xl font-semibold text-sm hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Run 5-Agent AI Verification
          </button>
        </form>
      )}
    </div>
  )
}
