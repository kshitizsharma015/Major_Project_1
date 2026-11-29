import { useRef } from 'react'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'


const GRADE_CONFIG = {
  'A': { label: 'Like New / Excellent', color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200', border: 'border-green-200 dark:border-green-800' },
  'B': { label: 'Good / Cosmetic Wear', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200', border: 'border-blue-200 dark:border-blue-800' },
  'C': { label: 'Fair / Functional Risk', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200', border: 'border-amber-200 dark:border-amber-800' }
}

const FRAUD_CONFIG = {
  'Authentic': { label: 'Authentic', color: 'text-green-600 dark:text-green-400', bg: 'bg-green-50 dark:bg-green-900/20' },
  'Suspicious': { label: 'Suspicious', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/20' },
  'Flagged Duplicate': { label: 'Flagged Duplicate', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-900/20' }
}

export default function InspectionCertificate({ listing, onClose }) {
  const certificateRef = useRef(null)

  const handleDownloadPDF = async () => {
    const element = certificateRef.current
    if (!element) return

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
    } catch (err) {
      console.error('PDF generation error:', err)
      alert('Failed to generate PDF certificate. Please try again.')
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

  return (
    <div
      ref={certificateRef}
      className="max-w-[210mm] min-h-[297mm] bg-white p-8 mx-auto font-sans"
    >
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.047A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-blue-800 dark:text-white">TrustLens AI</h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">AI-Powered Product Condition Verification</p>
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white">Inspection Certificate</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Certificate #TL-{listing.listing_id}</p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm text-gray-600 dark:text-gray-300">{new Date(listing.verified_at || listing.created_at).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v1m-6 0a2 2 0 002-2h2a2 2 0 002 2v6a2 2 0 002-2h2a2 2 0 002-2v-6a2 2 0 002-2h2a2 2 0 002-2v-6a2 2 0 002-2h2a2 2 0 002-2v-6a2 2 0 002-2h-2a2 2 0 00-2 2v2m-6 0a2 2 0 002-2h2a2 2 0 012 2v2m-6 0a2 2 0 012-2v2m0 0v2a2 2 0 01-2 2H5a2 2 0 01-2-2zm0 0v-2a2 2 0 012-2h2a2 2 0 002 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2h2a2 2 0 002 2v2z" />
            </svg>
            <span className="text-sm text-gray-600 dark:text-gray-300 font-mono">{truncatedHash}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-6">
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">Product Details</h3>
          <p className="text-sm text-gray-800 dark:text-gray-200"><strong>Title:</strong> {listing.product_name}</p>
          <p className="text-sm text-gray-800 dark:text-gray-200"><strong>Category:</strong> {listing.category}</p>
          <p className="text-sm text-gray-800 dark:text-gray-200"><strong>Seller:</strong> {seller.name || 'N/A'}</p>
        </div>
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">Verification Details</h3>
          <p className="text-sm text-gray-800 dark:text-gray-200"><strong>Grade:</strong> {grade.grade}</p>
          <p className="text-sm text-gray-800 dark:text-gray-200"><strong>Condition:</strong> {listing.inspection?.severity || 'N/A'}</p>
          <p className="text-sm text-gray-800 dark:text-gray-200"><strong>Authenticity:</strong> {fraudStatus}</p>
        </div>
      </div>

      {imageUrl && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">Product Image</h3>
          <img
            src={imageUrl}
            alt={listing.product_name}
            className="w-full h-48 object-cover rounded-lg border border-gray-200 dark:border-gray-700 cross-origin"
            loading="eager"
          />
        </div>
      )}

      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 mb-6">
        <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">Grading & Authenticity</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className={`p-3 rounded-lg ${gradeConfig.color} ${gradeConfig.border}`}>
            <p className="text-xs font-bold text-uppercase">{gradeConfig.label}</p>
            <p className="text-xs text-gray-600 dark:text-gray-400">{grade.summary || ''}</p>
          </div>
          <div className={`p-3 rounded-lg ${fraudConfig.bg}`}>
            <p className="text-xs font-bold">{fraudConfig.color}</p>
            <p className="text-xs text-gray-600 dark:text-gray-400">{proofOfPossession.verified ? 'Verified' : 'Not Verified'}</p>
          </div>
        </div>
      </div>

      {repairMatrix.repair_matrix && repairMatrix.repair_matrix.length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">Repair Cost Assessment</h3>
          <table className="w-full text-xs border-collapse border border-gray-200 dark:border-gray-700">
            <thead>
              <tr className="bg-gray-100 dark:bg-gray-700">
                <th className="px-2 py-1 text-left text-xs font-semibold text-gray-600 dark:text-gray-300">Defect</th>
                <th className="px-2 py-1 text-left text-xs font-semibold text-gray-600 dark:text-gray-300">Impact</th>
                <th className="px-2 py-1 text-right text-xs font-semibold text-gray-600 dark:text-gray-300">Cost</th>
              </tr>
            </thead>
            <tbody>
              {repairMatrix.repair_matrix.map((item, i) => (
                <tr key={i} className="border-b border-gray-100 dark:border-gray-700">
                  <td className="px-2 py-1 text-sm text-gray-700 dark:text-gray-300">{item.defect}</td>
                  <td className="px-2 py-1 text-sm text-gray-700 dark:text-gray-300 capitalize">{item.impact}</td>
                  <td className="px-2 py-1 text-sm text-gray-700 dark:text-gray-300 text-right">${item.min_cost} - ${item.max_cost}</td>
                </tr>
              ))}
              <tr className="bg-gray-100 dark:bg-gray-700 font-semibold">
                <td className="px-2 py-2 text-right">Total</td>
                <td className="px-2 py-2 text-right">${repairMatrix.total_estimated_repair_min} - ${repairMatrix.total_estimated_repair_max}</td>
                <td className="px-2 py-2 text-right"></td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 mb-6">
        <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">Condition Summary</h3>
        <p className="text-sm text-gray-700 dark:text-gray-300">{listing.concierge_summary?.buyer_explanation || 'No condition summary available.'}</p>
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 mt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-600 dark:text-gray-400">Seller Trust Score</p>
            <p className="text-sm font-bold text-gray-800 dark:text-white">{seller.trust_score || 'N/A'}/100</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{seller.reliability_tier || 'Unknown'} Tier</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-600 dark:text-gray-400">Listings</p>
            <p className="text-sm font-bold text-gray-800 dark:text-white">{seller.past_listings || 'N/A'}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Disputes: {seller.disputes || 'N/A'}</p>
          </div>
        </div>
      </div>

      <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700 text-center">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          TrustLens AI - AI-Powered Product Condition Verification<br />
          This certificate is generated automatically and verified using AI analysis.
        </p>
      </div>

      <div className="mt-6 text-center">
        <button
          onClick={handleDownloadPDF}
          className="w-full py-3 px-6 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Download Inspection Certificate (PDF)
        </button>
      </div>
    </div>
  )
}