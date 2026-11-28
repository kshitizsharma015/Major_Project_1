import { useState, useEffect } from 'react'
import { AlertTriangle, CheckCircle, Image, Send, Shield } from 'lucide-react'


export default function DisputeCenter() {
  const [listings, setListings] = useState([])
  const [selectedListingId, setSelectedListingId] = useState(null)
  const [selectedListing, setSelectedListing] = useState(null)
  const [receivedImage, setReceivedImage] = useState(null)
  const [receivedPreview, setReceivedPreview] = useState(null)
  const [buyerClaim, setBuyerClaim] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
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
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 text-primary-600 mx-auto animate-spin mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Loading listings...</p>
        </div>
      </div>
    )
  }

  if (!selectedListingId) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <Shield className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">No Listings Available</h2>
          <p className="text-gray-600 dark:text-gray-400">Create a listing first from Seller Upload</p>
        </div>
      </div>
    )
  }

  const severity = selectedListing.inspection?.severity || 'Unknown'
  const imageUrl = selectedListing.image_path ? 'http://localhost:8000' + selectedListing.image_path : null

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-amber-600" />
            Dispute Center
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
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Image className="w-5 h-5 text-primary-600" />
                File Dispute
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Upload a photo of the item you received and describe the issue.
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Received Item Photo *
                  </label>
                  <div className="border-2 border-dashed rounded-lg p-4 text-center transition-colors cursor-pointer hover:border-primary-400">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                    {receivedPreview ? (
                      <div className="relative max-w-xs mx-auto">
                        <img src={receivedPreview} alt="Received item" className="rounded-lg shadow-lg max-h-64 object-cover" />
                        <button
                          type="button"
                          onClick={() => { setReceivedImage(null); setReceivedPreview(null); }}
                          className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                          aria-label="Remove image"
                        >
                          <AlertTriangle className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <Image className="mx-auto h-10 w-10 text-gray-400" />
                        <p className="mt-2 text-gray-600 dark:text-gray-400">Click to upload received item photo</p>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Describe Your Claim *
                  </label>
                  <textarea
                    rows={4}
                    value={buyerClaim}
                    onChange={(e) => setBuyerClaim(e.target.value)}
                    placeholder="e.g., The screen has a crack that wasn't in the listing photos..."
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  />
                </div>

                {error && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-700 dark:text-red-300 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !receivedImage || !buyerClaim.trim()}
                  className="w-full py-3 px-6 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Send className="w-4 h-4 animate-spin" />
                      Filing Dispute...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Submit Dispute
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {showReport && disputeResult && (
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-primary-600" />
                  TrustLens Evidence Report
                </h2>
                <div className="grid gap-4 md:grid-cols-2 mb-6">
                  <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-3 overflow-hidden">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 text-center">Original Listing</p>
                    {imageUrl ? (
                      <img src={imageUrl} alt="Original" className="w-full h-48 object-cover rounded" />
                    ) : (
                      <div className="w-full h-48 flex items-center justify-center bg-gray-200 dark:bg-gray-600">
                        <Image className="w-8 h-8 text-gray-400" />
                      </div>
                    )}
                  </div>
                  <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-3 overflow-hidden">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 text-center">Received Item</p>
                    {receivedPreview ? (
                      <img src={receivedPreview} alt="Received" className="w-full h-48 object-cover rounded" />
                    ) : (
                      <div className="w-full h-48 flex items-center justify-center bg-gray-200 dark:bg-gray-600">
                        <Image className="w-8 h-8 text-gray-400" />
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className={disputeResult.new_damage_detected ? 'w-8 h-8 rounded-full flex items-center justify-center bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-400' : 'w-8 h-8 rounded-full flex items-center justify-center bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-400'}>
                      {disputeResult.new_damage_detected ? <AlertCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        New Damage Detected: {disputeResult.new_damage_detected ? 'Yes' : 'No'}
                      </p>
                    </div>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Analysis</p>
                    <p className="text-gray-700 dark:text-gray-300">{disputeResult.explanation}</p>
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <p className="text-xs font-medium text-blue-900 dark:text-blue-200 mb-2">Recommended Action</p>
                    <p className="text-blue-800 dark:text-blue-300 font-medium">{disputeResult.recommended_action}</p>
                  </div>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">Buyers Claim</h3>
                  <p className="text-blue-800 dark:text-blue-300">{buyerClaim}</p>
                </div>
              </div>
            )}
          </div>
        </div>
        </div>
      </div>
    </div>
  )
}