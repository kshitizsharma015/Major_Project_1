import { useState, useEffect } from 'react'
import { Upload, Package, DollarSign, Users, ArrowRight, CheckCircle, Loader2, Truck, Shield, AlertTriangle, Eye, MessageSquare, Image as ImageIcon, X, RefreshCw } from 'lucide-react'

const PIPELINE_STEPS = [
  { id: 'fraud', label: 'Fraud Check', icon: Shield, desc: 'Verifying authenticity & duplicates' },
  { id: 'inspector', label: 'Visual Inspection', icon: Eye, desc: 'Detecting defects & severity' },
  { id: 'pricing', label: 'Pricing & Trust', icon: DollarSign, desc: 'Calculating fair price & seller score' },
  { id: 'concierge', label: 'Summary', icon: MessageSquare, desc: 'Generating buyer-friendly report' }
]

const ANGLE_CONFIG = {
  front: { label: 'Front View', icon: Eye, desc: 'Main product view from the front' },
  back: { label: 'Back View', icon: ImageIcon, desc: 'Product view from the back' },
  sides_ports: { label: 'Sides / Ports', icon: Truck, desc: 'Side angles and port details' }
}

const SEVERITY_BADGES = {
  'None / Like New': { class: 'badge-verified', label: 'Like New', icon: CheckCircle },
  'Minor Cosmetic': { class: 'badge-cosmetic', label: 'Minor', icon: AlertTriangle },
  'Moderate Damage': { class: 'badge-cosmetic', label: 'Moderate', icon: AlertTriangle },
  'Functional Risk': { class: 'badge-risk', label: 'Risk', icon: AlertTriangle },
}

const FRAUD_BADGES = {
  'Authentic': { class: 'badge-authentic', label: 'Authentic', icon: CheckCircle },
  'Suspicious': { class: 'badge-suspicious', label: 'Suspicious', icon: AlertTriangle },
  'Flagged Duplicate': { class: 'badge-flagged', label: 'Flagged', icon: AlertTriangle },
}

const GRADE_BADGES = {
  'A': { class: 'badge-grade-a', label: 'Grade A', desc: 'Excellent' },
  'B': { class: 'badge-grade-b', label: 'Grade B', desc: 'Good' },
  'C': { class: 'badge-grade-c', label: 'Grade C', desc: 'Fair' },
  'D': { class: 'badge-grade-d', label: 'Grade D', desc: 'Poor' },
}

export default function SellerUpload({ onAnalysisComplete }) {
  const [formData, setFormData] = useState({
    product_name: '',
    category: 'Electronics',
    base_price: '',
    seller_id: 'seller_1'
  })
  const [images, setImages] = useState({
    front: null,
    back: null,
    sides_ports: null
  })
  const [previews, setPreviews] = useState({
    front: null,
    back: null,
    sides_ports: null
  })
  const [dragActive, setDragActive] = useState({
    front: false,
    back: false,
    sides_ports: false
  })
  const [sellers, setSellers] = useState([])
  const [sessionCode, setSessionCode] = useState(null)
  const [sessionCodeError, setSessionCodeError] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  useEffect(() => {
    fetch('http://localhost:8000/api/sellers')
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

  useEffect(() => {
    fetch('http://localhost:8000/api/session-code')
      .then(r => r.json())
      .then(data => setSessionCode(data.session_code))
      .catch(err => setSessionCodeError(err.message))
  }, [])

  const regenerateSessionCode = () => {
    fetch('http://localhost:8000/api/session-code')
      .then(r => r.json())
      .then(data => setSessionCode(data.session_code))
      .catch(err => setSessionCodeError(err.message))
  }

  useEffect(() => {
    if (!isAnalyzing) return
    const interval = setInterval(() => {
      setCurrentStep(prev => {
        if (prev >= PIPELINE_STEPS.length - 1) {
          clearInterval(interval)
          return prev
        }
        return prev + 1
      })
    }, 2500)
    return () => clearInterval(interval)
  }, [isAnalyzing])

  const handleDrag = (angle, e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(prev => ({ ...prev, [angle]: true }))
    else setDragActive(prev => ({ ...prev, [angle]: false }))
  }

  const handleDrop = (angle, e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(prev => ({ ...prev, [angle]: false }))
    if (e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0]
      if (file.type.startsWith('image/')) {
        setImages(prev => ({ ...prev, [angle]: file }))
        setPreviews(prev => ({ ...prev, [angle]: URL.createObjectURL(file) }))
      }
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

  const hasAnyImage = () => {
    return images.front || images.back || images.sides_ports
  }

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
      const resp = await fetch('http://localhost:8000/api/analyze', {
        method: 'POST',
        body: fd
      })
      const data = await resp.json()
      if (!resp.ok) throw new Error(data.detail || 'Analysis failed')

      setResult(data.listing)
      setIsAnalyzing(false)
      setCurrentStep(PIPELINE_STEPS.length - 1)
    } catch (err) {
      setIsAnalyzing(false)
      setError(err.message)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  // Result display
  if (result) {
    const severity = result.inspection?.severity || 'Unknown'
    const fraudStatus = result.fraud_analysis?.fraud_status || 'Unknown'
    const grade = result.refurbished_grade?.grade || 'B'
    const pricing = result.pricing_trust?.fair_price_range
    const seller = result.pricing_trust?.seller_trust

    const severityBadge = SEVERITY_BADGES[severity] || { class: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200', label: severity, icon: AlertTriangle }
    const fraudBadge = FRAUD_BADGES[fraudStatus] || { class: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200', label: fraudStatus, icon: AlertTriangle }
    const gradeBadge = GRADE_BADGES[grade] || { class: 'badge-grade-b', label: `Grade ${grade}`, desc: 'Good' }

    const SeverityIcon = severityBadge.icon
    const FraudIcon = fraudBadge.icon

    return (
      <div className="animate-slide-up">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Success Header */}
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Listing Created Successfully</h2>
            <p className="text-slate-600 dark:text-slate-400">Your product has been verified and is ready for buyers</p>
          </div>

          {/* Key Results Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-5 card-hover">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${severityBadge.class}`}>
                  <SeverityIcon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Condition</p>
                  <p className="font-semibold text-slate-900 dark:text-white">{severityBadge.label}</p>
                </div>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-5 card-hover">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${fraudBadge.class}`}>
                  <FraudIcon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Authenticity</p>
                  <p className="font-semibold text-slate-900 dark:text-white">{fraudBadge.label}</p>
                </div>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-5 card-hover">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${gradeBadge.class}`}>
                  <span className="font-bold text-sm">{grade}</span>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Refurbished Grade</p>
                  <p className="font-semibold text-slate-900 dark:text-white">{gradeBadge.label}</p>
                </div>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-5 card-hover">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Fair Price</p>
                  <p className="font-semibold text-slate-900 dark:text-white">${pricing?.recommended_price?.toFixed(2) || 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => {
                setResult(null)
                setImages({ front: null, back: null, sides_ports: null })
                setPreviews({ front: null, back: null, sides_ports: null })
                setFormData({ product_name: '', category: 'Electronics', base_price: '', seller_id: 'seller_1' })
                setCurrentStep(0)
              }}
              className="w-full sm:w-auto px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-all duration-200 shadow-lg shadow-indigo-500/25"
            >
              <Package className="w-4 h-4 inline mr-2" />
              Create Another Listing
            </button>
            <button
              onClick={() => onAnalysisComplete?.(result.listing_id)}
              className="w-full sm:w-auto px-6 py-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-all duration-200"
            >
              <ArrowRight className="w-4 h-4 inline mr-2" />
              View in Buyer View
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Loading skeleton for sellers
  if (sellers.length === 0 && !isAnalyzing) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
        {[1, 2, 3].map(i => (
          <div key={i} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-6">
            <div className="skeleton h-4 w-1/4 rounded mb-4" />
            <div className="skeleton h-4 w-full rounded" />
            <div className="skeleton h-4 w-full rounded mt-2" />
          </div>
        ))}
      </div>
    )
  }

  // Pre-compute step styles
  const stepStyles = PIPELINE_STEPS.map((_, idx) => {
    if (idx < currentStep) return 'flex items-center justify-center w-12 h-12 rounded-xl transition-all bg-indigo-600 text-white shadow-lg shadow-indigo-500/25'
    if (idx === currentStep) return 'flex items-center justify-center w-12 h-12 rounded-xl transition-all bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 animate-pulse-soft ring-4 ring-indigo-500/20'
    return 'flex items-center justify-center w-12 h-12 rounded-xl transition-all bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
  })

  const stepLabelStyles = PIPELINE_STEPS.map((_, idx) => {
    return 'mt-2 text-xs font-medium text-center w-28 ' + (idx <= currentStep ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400')
  })

  const connectorStyles = PIPELINE_STEPS.map((_, idx) => {
    return 'absolute top-6 left-1/2 w-full h-0.5 -ml-1/2 ' + (idx < currentStep ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700')
  })

  return (
    <div className="animate-fade-in">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Session Code Callout */}
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200/50 dark:border-amber-800/50 rounded-2xl p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-amber-900 dark:text-amber-200 mb-1">Physical Ownership Verification</h3>
              <p className="text-amber-700 dark:text-amber-300 text-sm mb-3">
                Write this code on a sticky note next to your item to prove physical ownership:
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono font-bold text-2xl lg:text-3xl bg-white dark:bg-slate-800 px-4 py-2 rounded-xl border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-100 tracking-widest select-all">
                  {sessionCode}
                </span>
                <button
                  onClick={regenerateSessionCode}
                  disabled={isAnalyzing}
                  className="px-4 py-2 text-sm font-medium bg-amber-600 text-white rounded-xl hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Regenerate
                </button>
              </div>
              {sessionCodeError && (
                <p className="text-xs text-amber-500 dark:text-amber-400 mt-2">{sessionCodeError}</p>
              )}
            </div>
          </div>
        </div>

        {/* Pipeline Progress */}
        {isAnalyzing && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-6">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
              AI Agent Pipeline Progress
            </h3>
            <div className="flex items-center justify-between relative">
              <div className="absolute top-6 left-12 right-12 h-0.5 bg-slate-200 dark:bg-slate-700" />
              {PIPELINE_STEPS.map((step, idx) => (
                <div key={step.id} className="flex flex-col items-center relative z-10">
                  <div className={stepStyles[idx]}>
                    {idx < currentStep ? (
                      <CheckCircle className="w-6 h-6" />
                    ) : (
                      <step.icon className="w-6 h-6" />
                    )}
                  </div>
                  <span className={stepLabelStyles[idx]}>
                    {step.label}
                  </span>
                  {idx < PIPELINE_STEPS.length - 1 && (
                    <div className={connectorStyles[idx]} />
                  )}
                </div>
              ))}
            </div>
            <p className="mt-6 text-sm text-center text-slate-600 dark:text-slate-400">
              {PIPELINE_STEPS[currentStep]?.desc || 'Processing...'}
            </p>
          </div>
        )}

        {!isAnalyzing && (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Product Images */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Upload className="w-5 h-5 text-indigo-600" />
                  Product Images (Multi-Angle)
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {Object.values(images).filter(Boolean).length}/3 uploaded
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
                Upload at least one image. Add back and sides/ports views for multi-angle consistency check.
              </p>
              <div className="grid gap-4 md:grid-cols-3">
                {Object.keys(ANGLE_CONFIG).map((angle) => {
                  const config = ANGLE_CONFIG[angle]
                  const isActive = dragActive[angle]
                  const preview = previews[angle]
                  const imageFile = images[angle]

                  const dropzoneStyle = `
                    border-2 border-dashed rounded-2xl p-6 text-center transition-all duration-200 cursor-pointer relative overflow-hidden
                    ${isActive 
                      ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-900/20' 
                      : 'border-slate-300 dark:border-slate-600 hover:border-indigo-400'}
                  `

                  return (
                    <div key={angle} className="space-y-3">
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">{config.label}</label>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{config.desc}</p>
                      <div
                        className={dropzoneStyle}
                        onDragEnter={(e) => handleDrag(angle, e)}
                        onDragLeave={(e) => handleDrag(angle, e)}
                        onDragOver={(e) => handleDrag(angle, e)}
                        onDrop={(e) => handleDrop(angle, e)}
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
                          <div className="relative max-w-xs mx-auto">
                            <img
                              src={preview}
                              alt={config.label}
                              className="rounded-xl shadow-lg max-h-48 object-cover w-full"
                            />
                            <button
                              type="button"
                              onClick={() => removeImage(angle)}
                              className="absolute top-2 right-2 p-1.5 bg-rose-500 text-white rounded-full hover:bg-rose-600 transition-colors"
                              aria-label={`Remove ${config.label}`}
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <config.icon className="mx-auto h-10 w-10 text-slate-400 dark:text-slate-500 mb-3" />
                            <p className="text-slate-600 dark:text-slate-400 mb-1">Drag & drop image here</p>
                            <p className="text-xs text-slate-400 dark:text-slate-500 mb-3">or</p>
                            <button
                              type="button"
                              onClick={() => document.getElementById(`image-upload-${angle}`).click()}
                              className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors text-sm font-medium"
                            >
                              Choose File
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Product Details */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-6 space-y-6">
              <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Package className="w-5 h-5 text-indigo-600" />
                Product Details
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Product Name *</label>
                  <input
                    type="text"
                    name="product_name"
                    value={formData.product_name}
                    onChange={handleChange}
                    placeholder="e.g., iPhone 14 Pro Max 256GB"
                    className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
                  >
                    <option value="Electronics">Electronics</option>
                    <option value="Fashion">Fashion</option>
                    <option value="Home & Garden">Home & Garden</option>
                    <option value="Sports">Sports</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Original Price ($) *</label>
                  <input
                    type="number"
                    name="base_price"
                    value={formData.base_price}
                    onChange={handleChange}
                    placeholder="1000.00"
                    step="0.01"
                    min="0.01"
                    className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Seller *</label>
                  <select
                    name="seller_id"
                    value={formData.seller_id}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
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

            {/* Error Display */}
            {error && (
              <div className="bg-rose-50 dark:bg-rose-900/20 border border-rose-200/50 dark:border-rose-800/50 rounded-xl p-4 text-rose-700 dark:text-rose-300 flex items-center gap-3 animate-fade-in">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isAnalyzing || !hasAnyImage()}
              className="w-full py-4 px-6 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Analyzing with AI...
                </>
              ) : (
                <>
                  <Shield className="w-5 h-5" />
                  Submit for AI Verification
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}