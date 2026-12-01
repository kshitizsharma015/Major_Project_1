import { useRef, useState } from 'react'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { Loader2, Download } from 'lucide-react'
import { API_BASE_URL } from '../config'

const GRADE_STYLE = {
  A: { label: 'Grade A — Like New / Excellent', bg: '#ecfdf5', text: '#065f46', border: '#a7f3d0' },
  B: { label: 'Grade B — Good / Cosmetic Wear', bg: '#fffbeb', text: '#92400e', border: '#fde68a' },
  C: { label: 'Grade C — Fair / Functional Risk', bg: '#fff1f2', text: '#9f1239', border: '#fecdd3' },
  D: { label: 'Grade D — Poor / Significant Damage', bg: '#fff1f2', text: '#9f1239', border: '#fecdd3' },
}

const FRAUD_STYLE = {
  'Authentic': { label: 'Authentic', text: '#047857', bg: '#ecfdf5', border: '#a7f3d0' },
  'Suspicious': { label: 'Suspicious', text: '#b45309', bg: '#fffbeb', border: '#fde68a' },
  'Flagged Duplicate': { label: 'Flagged Duplicate', text: '#be123c', bg: '#fff1f2', border: '#fecdd3' },
}

const SEVERITY_LABEL = {
  'None / Like New': 'Like New',
  'Minor Cosmetic': 'Minor Cosmetic',
  'Moderate Damage': 'Moderate Damage',
  'Functional Risk': 'Functional Risk',
}

export default function InspectionCertificate({ listing, onClose }) {
  const certificateRef = useRef(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [imgError, setImgError] = useState(false)

  const grade = listing.refurbished_grade || { grade: 'B', label: 'Good / Cosmetic Wear', summary: '' }
  const gradeStyle = GRADE_STYLE[grade.grade] || GRADE_STYLE.B
  const fraudStatus = listing.fraud_analysis?.fraud_status || 'Authentic'
  const fraudStyle = FRAUD_STYLE[fraudStatus] || FRAUD_STYLE.Authentic
  const pricing = listing.pricing_trust?.fair_price_range || {}
  const repairMatrix = listing.repair_matrix || { total_estimated_repair_min: 0, total_estimated_repair_max: 0, repair_matrix: [] }
  const inspection = listing.inspection || {}
  const proofOfPossession = inspection.proof_of_possession || { verified: false }
  const seller = listing.pricing_trust?.seller_trust || {}
  const primaryImageUrl =
    listing.primary_image_url ||
    listing.image_urls?.front ||
    listing.image_urls?.back ||
    listing.image_urls?.sides_ports ||
    null
  const imageUrl = primaryImageUrl ? API_BASE_URL + primaryImageUrl : null

  const truncatedHash = listing.verification_hash ? listing.verification_hash.substring(0, 24) + '...' : 'N/A'
  const severity = inspection.severity || 'Unknown'
  const severityLabel = SEVERITY_LABEL[severity] || severity

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price || 0)
  }

  const generateFallbackPDF = () => {
    const pdf = new jsPDF('p', 'mm', 'a4')
    let y = 20
    pdf.setFontSize(18)
    pdf.text('TrustLens AI — Inspection Certificate', 15, y)
    y += 10
    pdf.setFontSize(11)
    pdf.text(`Certificate #: TL-${listing.listing_id}`, 15, y)
    y += 7
    pdf.text(`Verified Date: ${new Date(listing.verified_at || listing.created_at).toLocaleDateString()}`, 15, y)
    y += 7
    pdf.text(`Verification Hash: ${listing.verification_hash || 'N/A'}`, 15, y)
    y += 12
    pdf.setFontSize(13)
    pdf.text(`Product: ${listing.product_name} (${listing.category})`, 15, y)
    y += 8
    pdf.setFontSize(11)
    pdf.text(`Seller: ${seller.name || 'N/A'} (Trust Score: ${seller.trust_score || 'N/A'}/100)`, 15, y)
    y += 7
    pdf.text(`Refurbished Grade: ${gradeStyle.label}`, 15, y)
    y += 7
    pdf.text(`Condition Severity: ${severityLabel}`, 15, y)
    y += 7
    pdf.text(`Authenticity: ${fraudStatus} | Ownership: ${proofOfPossession.verified ? 'Verified' : 'Not Verified'}`, 15, y)
    y += 7
    pdf.text(`Fair Resale Price: ${formatPrice(pricing.recommended_price)} (${formatPrice(pricing.min_price)} - ${formatPrice(pricing.max_price)})`, 15, y)
    y += 10
    const summaryLines = pdf.splitTextToSize(`Condition Summary: ${listing.concierge_summary?.buyer_explanation || 'N/A'}`, 180)
    pdf.text(summaryLines, 15, y)
    const fileName = `TrustLens-Certificate-${listing.listing_id}.pdf`
    pdf.save(fileName)
    return fileName
  }

  const handleDownloadPDF = async () => {
    const element = certificateRef.current
    if (!element || isGenerating) return

    setIsGenerating(true)
    const fileName = `TrustLens-Certificate-${listing.listing_id}.pdf`
    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        logging: false,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          // Strip external Tailwind v4 stylesheets in the cloned document to avoid oklch() parse errors
          clonedDoc.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => node.remove())
        }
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

      pdf.save(fileName)
      window.dispatchEvent(new CustomEvent('app-toast', {
        detail: { message: `Downloaded ${fileName}`, type: 'success' }
      }))
    } catch (err) {
      console.warn('html2canvas PDF failed, using direct jsPDF fallback:', err)
      try {
        generateFallbackPDF()
        window.dispatchEvent(new CustomEvent('app-toast', {
          detail: { message: `Downloaded ${fileName}`, type: 'success' }
        }))
      } catch (fallbackErr) {
        console.error('PDF fallback error:', fallbackErr)
        window.dispatchEvent(new CustomEvent('app-toast', {
          detail: { message: 'Failed to generate PDF certificate', type: 'error' }
        }))
      }
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
      {/* Modal Controls (excluded from PDF capture) */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px', backgroundColor: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
        <span style={{ fontSize: '14px', fontWeight: 600, color: '#334155' }}>Inspection Certificate Preview</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={handleDownloadPDF}
            disabled={isGenerating}
            style={{
              padding: '8px 16px',
              backgroundColor: '#4f46e5',
              color: '#ffffff',
              borderRadius: '10px',
              fontSize: '14px',
              fontWeight: 600,
              border: 'none',
              cursor: isGenerating ? 'not-allowed' : 'pointer',
              opacity: isGenerating ? 0.65 : 1,
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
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
              style={{
                padding: '8px 16px',
                backgroundColor: '#ffffff',
                color: '#334155',
                border: '1px solid #cbd5e1',
                borderRadius: '10px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Pure Inline-Styled Certificate Body (100% html2canvas-safe, zero oklch) */}
      <div
        ref={certificateRef}
        style={{
          maxWidth: '210mm',
          minHeight: '260mm',
          backgroundColor: '#ffffff',
          color: '#0f172a',
          padding: '32px',
          margin: '0 auto',
          fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif"
        }}
      >
        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#4f46e5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', fontWeight: 800, fontSize: '16px' }}>
                TL
              </div>
              <div>
                <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', margin: 0 }}>TrustLens AI</h1>
                <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>AI-Powered Product Condition Verification</p>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#0f172a', margin: 0 }}>Inspection Certificate</h2>
              <p style={{ fontSize: '13px', color: '#64748b', margin: '2px 0 0 0' }}>Certificate #TL-{listing.listing_id}</p>
            </div>
          </div>

          <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#475569' }}>
            <span>Verified: {new Date(listing.verified_at || listing.created_at).toLocaleDateString()}</span>
            <span style={{ fontFamily: 'monospace' }}>SHA-256: {truncatedHash}</span>
          </div>
        </div>

        {/* Product & Verification Info */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
          <div style={{ backgroundColor: '#f8fafc', borderRadius: '12px', padding: '14px', border: '1px solid #e2e8f0' }}>
            <h3 style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', margin: '0 0 8px 0' }}>Product Details</h3>
            <p style={{ fontSize: '13px', color: '#1e293b', margin: '4px 0' }}><strong>Title:</strong> {listing.product_name}</p>
            <p style={{ fontSize: '13px', color: '#1e293b', margin: '4px 0' }}><strong>Category:</strong> {listing.category}</p>
            <p style={{ fontSize: '13px', color: '#1e293b', margin: '4px 0' }}><strong>Seller:</strong> {seller.name || 'N/A'}</p>
          </div>
          <div style={{ backgroundColor: '#f8fafc', borderRadius: '12px', padding: '14px', border: '1px solid #e2e8f0' }}>
            <h3 style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', margin: '0 0 8px 0' }}>Verification Details</h3>
            <p style={{ fontSize: '13px', color: '#1e293b', margin: '4px 0' }}><strong>Refurbished Grade:</strong> Grade {grade.grade}</p>
            <p style={{ fontSize: '13px', color: '#1e293b', margin: '4px 0' }}><strong>Condition:</strong> {severityLabel}</p>
            <p style={{ fontSize: '13px', color: '#1e293b', margin: '4px 0' }}><strong>Authenticity:</strong> {fraudStatus}</p>
          </div>
        </div>

        {/* Product Image */}
        {imageUrl && !imgError && (
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', margin: '0 0 8px 0' }}>Verified Product Photo</h3>
            <img
              src={imageUrl}
              alt={listing.product_name}
              crossOrigin="anonymous"
              onError={() => setImgError(true)}
              style={{ width: '100%', height: '190px', objectFit: 'cover', borderRadius: '12px', border: '1px solid #e2e8f0' }}
            />
          </div>
        )}

        {/* Grade & Ownership */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
          <div style={{ padding: '14px', borderRadius: '12px', backgroundColor: gradeStyle.bg, border: `1px solid ${gradeStyle.border}`, color: gradeStyle.text }}>
            <p style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', margin: '0 0 4px 0' }}>{gradeStyle.label}</p>
            <p style={{ fontSize: '13px', margin: 0 }}>{grade.summary || 'Condition verified by AI inspection.'}</p>
          </div>
          <div style={{ padding: '14px', borderRadius: '12px', backgroundColor: fraudStyle.bg, border: `1px solid ${fraudStyle.border}`, color: fraudStyle.text }}>
            <p style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', margin: '0 0 4px 0' }}>Authenticity & Ownership</p>
            <p style={{ fontSize: '13px', margin: 0 }}>{fraudStatus} • {proofOfPossession.verified ? 'Physical Ownership Verified' : 'Ownership Unverified'}</p>
          </div>
        </div>

        {/* Repair Matrix */}
        {repairMatrix.repair_matrix && repairMatrix.repair_matrix.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', margin: '0 0 8px 0' }}>Repair Cost Assessment</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', border: '1px solid #e2e8f0' }}>
              <thead>
                <tr style={{ backgroundColor: '#f1f5f9' }}>
                  <th style={{ padding: '8px 12px', textAlign: 'left', color: '#475569' }}>Defect</th>
                  <th style={{ padding: '8px 12px', textAlign: 'left', color: '#475569' }}>Impact</th>
                  <th style={{ padding: '8px 12px', textAlign: 'right', color: '#475569' }}>Cost Range</th>
                </tr>
              </thead>
              <tbody>
                {repairMatrix.repair_matrix.map((item, i) => (
                  <tr key={i} style={{ borderTop: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '8px 12px', color: '#0f172a', textTransform: 'capitalize' }}>{item.defect}</td>
                    <td style={{ padding: '8px 12px', color: '#334155' }}>{item.impact}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600 }}>{formatPrice(item.min_cost)} — {formatPrice(item.max_cost)}</td>
                  </tr>
                ))}
                <tr style={{ backgroundColor: '#f8fafc', borderTop: '1px solid #cbd5e1', fontWeight: 700 }}>
                  <td colSpan="2" style={{ padding: '8px 12px', textAlign: 'right' }}>Total Estimated Repair</td>
                  <td style={{ padding: '8px 12px', textAlign: 'right' }}>{formatPrice(repairMatrix.total_estimated_repair_min)} — {formatPrice(repairMatrix.total_estimated_repair_max)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Condition Summary */}
        <div style={{ backgroundColor: '#f8fafc', borderRadius: '12px', padding: '14px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', margin: '0 0 6px 0' }}>Condition Summary</h3>
          <p style={{ fontSize: '13px', color: '#334155', lineHeight: 1.5, margin: 0 }}>
            {listing.concierge_summary?.buyer_explanation || 'No condition summary available.'}
          </p>
        </div>

        {/* Seller & Valuation Footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', marginBottom: '20px' }}>
          <div>
            <p style={{ fontSize: '11px', color: '#64748b', margin: '0 0 2px 0' }}>Seller Trust Score</p>
            <p style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', margin: 0 }}>{seller.trust_score || 'N/A'}/100</p>
            <p style={{ fontSize: '11px', color: '#64748b', margin: 0 }}>{seller.reliability_tier || 'Unknown'} Tier</p>
          </div>
          <div>
            <p style={{ fontSize: '11px', color: '#64748b', margin: '0 0 2px 0' }}>Past Listings / Disputes</p>
            <p style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a', margin: 0 }}>{seller.past_listings || 0} / {seller.disputes || 0}</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: '11px', color: '#64748b', margin: '0 0 2px 0' }}>Fair Resale Valuation</p>
            <p style={{ fontSize: '20px', fontWeight: 800, color: '#4f46e5', margin: 0 }}>{formatPrice(pricing.recommended_price)}</p>
            <p style={{ fontSize: '11px', color: '#64748b', margin: 0 }}>Range: {formatPrice(pricing.min_price)} — {formatPrice(pricing.max_price)}</p>
          </div>
        </div>

        <div style={{ paddingTop: '14px', borderTop: '1px solid #e2e8f0', textAlign: 'center', fontSize: '11px', color: '#64748b' }}>
          TrustLens AI — AI-Powered Product Condition Verification • Generated automatically with SHA-256 integrity seal.
        </div>
      </div>
    </div>
  )
}
