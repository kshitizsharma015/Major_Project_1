import { useRef, useState } from 'react'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { Loader2, Download } from 'lucide-react'


const GRADE_CONFIG = {
  'A': { label: 'Grade A — Like New / Excellent', color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-200', border: 'border-emerald-200 dark:border-emerald-800/50' },
  'B': { label: 'Grade B — Good / Cosmetic Wear', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200', border: 'border-blue-200 dark:border-blue-800/50' },
  'C': { label: 'Grade C — Fair / Functional Risk', color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200', border: 'border-amber-200 dark:border-amber-800/50' },
  'D': { label: 'Grade D — Poor / Significant Damage', color: 'bg-rose-100 dark:bg-rose-900/30 text-rose-800 dark:text-rose-200', border: 'border-rose-200 dark:border-rose-800/50' }
}

const FRAUD_CONFIG = {
  'Authentic': { label: 'Authentic', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
  'Suspicious': { label: 'Suspicious', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/20' },
  'Flagged Duplicate': { label: 'Flagged Duplicate', color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-900/20' }
}

const SEVERITY_CONFIG = {
  'None / Like New': { label: 'Like New', color: 'badge-verified' },
  'Minor Cosmetic': { label: 'Minor', color: 'badge-cosmetic' },
  'Moderate Damage': { label: 'Moderate', color: 'badge-cosmetic' },
  'Functional Risk': { label: 'Risk', color: 'badge-risk' }
}

export default function InspectionCertificate({ listing, onClose }) {
  const certificateRef = useRef(null)
  const [isGenerating, setIsGenerating] = useState(false)

  const handleDownloadPDF = async () => {
    const element = certificateRef.current
    if (!element || isGenerating) return

    setIsGenerating(true)
    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        letterRendering: true,
        backgroundColor: '#ffffff'
      })

      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const imgWidth = pageWidth
      const imgHeight = (canvas.height * imgWidth) / canvas.width

      let heightLeft = imgHeight
      let position = 0

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
      heightLeft -= pageHeight

      while (heightLeft > 0) {
        position = heightLeft - imgHeight
        pdf.addPage()
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
        heightLeft -= pageHeight
      }

      const fileName = `TrustLens-Certificate-${listing.listing_id}.pdf`
      pdf.save(fileName)
      window.dispatchEvent(new CustomEvent('app-toast', {
        detail: { message: `Downloaded ${fileName}`, type: 'success' }
      }))
    } catch (err) {
      console.error('PDF generation error:', err)
      window.dispatchEvent(new CustomEvent('app-toast', {
        detail: { message: 'Failed to generate PDF certificate', type: 'error' }
      }))
    } finally {
      setIsGenerating(false)
    }
  }

  const grade = listing.refurbished_grade || { grade: 'B', label: 'Good / Cosmetic Wear', summary: '' }
  const gradeConfig = GRADE_CONFIG[grade.grade] || GRADE_CONFIG['B']
  const fraudStatus = listing.fraud_analysis?.fraud_status || 'Unknown'
  const fraudConfig = FRAUD_CONFIG[fraudStatus] || FRAUD_CONFIG['Authentic']
  const pricing = listing.pricing_trust?.fair_price_range || {}
  const repairMatrix = listing.repair_matrix || { total_estimated_repair_min: 0, total_estimated_repair_max: 0, repair_matrix: [] }
  const inspection = listing.inspection || {}
  const proofOfPossession = inspection.proof_of_possession || { verified: false }
  const seller = listing.pricing_trust?.seller_trust || {}
  const imageUrls = listing.image_urls || {}
  const primaryImageUrl = imageUrls.front || imageUrls.back || imageUrls.sides_ports || null
  const imageUrl = primaryImageUrl ? 'http://localhost:8000' + primaryImageUrl : null

  const truncatedHash = listing.verification_hash ? listing.verification_hash.substring(0, 16) + '...' : 'N/A'
  const severity = inspection.severity || 'Unknown'
  const severityConfig = SEVERITY_CONFIG[severity] || { label: severity, color: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200' }

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(price)
  }

  return (
    <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 bg-slate-100 border-b border-slate-200">
        <span className="text-sm font-semibold text-slate-700">Inspection Certificate Preview</span>
        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadPDF}
            disabled={isGenerating}
            className="py-2 px-4 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 disabled:opacity-60 transition-all duration-200 flex items-center gap-2 cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating PDF...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Download PDF
              </>
            )}
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="py-2 px-4 bg-white text-slate-700 border border-slate-300 rounded-xl text-sm font-medium hover:bg-slate-50 transition-all duration-200"
            >
              Close
            </button>
          )}
        </div>
      </div>
      <div
        ref={certificateRef}
        className="max-w-[210mm] min-h-[297mm] bg-white p-8 mx-auto font-sans"
      >
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.047A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">TrustLens AI</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">AI-Powered Product Condition Verification</p>
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Inspection Certificate</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Certificate #TL-{listing.listing_id}</p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm text-slate-600 dark:text-slate-300">{new Date(listing.verified_at || listing.created_at).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v1m-6 0a2 2 0 002-2h2a2 2 0 002 2v6a2 2 0 002-2h2a2 2 0 002-2v-6a2 2 0 002-2h2a2 2 0 002-2v-6a2 2 0 002-2h2a2 2 0 002-2v-6a2 2 0 002-2h2a2 2 0 002-2v-6a2 2 0 002-2h-2a2 2 0 00-2 2v2m-6 0a2 2 0 002-2h2a2 2 0 012 2v2m-6 0a2 2 0 012-2v2m0 0v2a2 2 0 01-2 2H5a2 2 0 01-2-2zm0 0v-2a2 2 0 012-2h2a2 2 0 002 2v2m-6 0a2 2 0 012-2v2m0 0v2a2 2 0 01-2 2H5a2 2 0 01-2-2zm0 0v-2a2 2 0 012-2h2a2 2 0 002 2v2m-6 0a2 2 0 012-2h2a2 2 0 012 2v2m0 0v2a2 2 0 01-2 2H5a2 2 0 01-2-2zm0 0v-2a2 2 0 012-2h2a2 2 0 002 2v2z" />
            </svg>
            <span className="text-sm text-slate-600 dark:text-slate-300 font-mono">{truncatedHash}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-6">
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200/50 dark:border-slate-700/50">
          <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Product Details</h3>
          <p className="text-sm text-slate-800 dark:text-slate-200"><strong>Title:</strong> {listing.product_name}</p>
          <p className="text-sm text-slate-800 dark:text-slate-200"><strong>Category:</strong> {listing.category}</p>
          <p className="text-sm text-slate-800 dark:text-slate-200"><strong>Seller:</strong> {seller.name || 'N/A'}</p>
        </div>
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200/50 dark:border-slate-700/50">
          <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Verification Details</h3>
          <p className="text-sm text-slate-800 dark:text-slate-200"><strong>Grade:</strong> {grade.grade}</p>
          <p className="text-sm text-slate-800 dark:text-slate-200"><strong>Condition:</strong> {severityConfig.label}</p>
          <p className="text-sm text-slate-800 dark:text-slate-200"><strong>Authenticity:</strong> {fraudStatus}</p>
        </div>
      </div>

      {imageUrl && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Product Image</h3>
          <img
            src={imageUrl}
            alt={listing.product_name}
            className="w-full h-48 object-cover rounded-xl border border-slate-200/50 dark:border-slate-700/50 cross-origin"
            loading="eager"
          />
        </div>
      )}

      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200/50 dark:border-slate-700/50 mb-6">
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-3">Grading & Authenticity</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className={`p-4 rounded-xl ${gradeConfig.color} ${gradeConfig.border}`}>
            <p className="text-xs font-bold uppercase tracking-wide mb-1">{gradeConfig.label}</p>
            <p className="text-sm opacity-90">{grade.summary || ''}</p>
          </div>
          <div className={`p-4 rounded-xl ${fraudConfig.bg}`}>
            <p className="text-xs font-bold uppercase tracking-wide mb-1">{fraudConfig.label}</p>
            <p className={`text-sm ${fraudConfig.color}`}>{proofOfPossession.verified ? 'Verified' : 'Not Verified'}</p>
          </div>
        </div>
      </div>

      {repairMatrix.repair_matrix && repairMatrix.repair_matrix.length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-3">Repair Cost Assessment</h3>
          <table className="w-full text-xs border-collapse border border-slate-200/50 dark:border-slate-700/50">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800/50">
                <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">Defect</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">Impact</th>
                <th className="px-3 py-2 text-right text-xs font-semibold text-slate-500 dark:text-slate-400">Cost Range</th>
              </tr>
            </thead>
            <tbody>
              {repairMatrix.repair_matrix.map((item, i) => (
                <tr key={i} className="border-b border-slate-100/50 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-3 py-2 text-sm text-slate-800 dark:text-slate-200">{item.defect}</td>
                  <td className="px-3 py-2 text-sm text-slate-800 dark:text-slate-200">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      item.impact === 'Critical Functional Risk' || item.impact === 'high' ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400' :
                      item.impact === 'Moderate Impact' || item.impact === 'medium' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' :
                      'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                    }`}>
                      {item.impact}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-sm text-slate-800 dark:text-slate-200 text-right font-medium">{formatPrice(item.min_cost)} — {formatPrice(item.max_cost)}</td>
                </tr>
              ))}
              <tr className="bg-slate-100 dark:bg-slate-800/50 font-semibold">
                <td colSpan="2" className="px-3 py-3 text-right">Total Estimated</td>
                <td className="px-3 py-3 text-right">{formatPrice(repairMatrix.total_estimated_repair_min)} — {formatPrice(repairMatrix.total_estimated_repair_max)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200/50 dark:border-slate-700/50 mb-6">
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Condition Summary</h3>
        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{listing.concierge_summary?.buyer_explanation || 'No condition summary available.'}</p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-700/50 rounded-xl p-4 mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Seller Trust Score</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{seller.trust_score || 'N/A'}/100</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{seller.reliability_tier || 'Unknown'} Tier</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Listings</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{seller.past_listings || 'N/A'}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Disputes: {seller.disputes || 'N/A'}</p>
          </div>
          <div className="w-full md:w-auto h-px bg-slate-200/50 dark:bg-slate-700/50 md:h-auto md:w-px" />
          <div className="text-center md:text-left">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Fair Price</p>
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{formatPrice(pricing.recommended_price || 0)}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Range: {formatPrice(pricing.min_price || 0)} — {formatPrice(pricing.max_price || 0)}</p>
          </div>
        </div>
      </div>

      <div className="mt-8 pt-6 border-t border-slate-200/50 dark:border-slate-700/50 text-center">
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          TrustLens AI — AI-Powered Product Condition Verification<br />
          This certificate is generated automatically and verified using AI analysis.
        </p>
      </div>
      </div>
    </div>
  )
}