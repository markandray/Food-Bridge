// src/utils/pdf/donationCertificate.js
//
// Pure PDF generation utility for FoodBridge Donation Certificates.
// No React, no Firestore — receives pre-computed data and produces a download.
//
// Designed for future extension:
//   - addImage() calls can accept a QR code base64 string
//   - Signature block: add doc.text() below the recognition message
//   - Multi-page: use doc.addPage() before any section that overflows

import { jsPDF } from 'jspdf';
import { getTopDonatedTags, getNgoPartnerBreakdown } from "../../services/analytics.service";
import { KG_TO_MEALS_RATIO } from '../constants';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Generate a certificate ID: FB-YYYY-MM-XXXX
const generateCertificateId = (year, month) => {
  const random = String(Math.floor(Math.random() * 9000) + 1000);
  const mm     = String(month).padStart(2, '0');
  return `FB-${year}-${mm}-${random}`;
};

// Convert a Firestore Timestamp or Date to a JS Date safely
const toDate = (ts) => {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') return ts.toDate();
  if (ts instanceof Date) return ts;
  return null;
};

// Month name from 1-indexed month number
const MONTH_NAMES = [
  '', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

// ---------------------------------------------------------------------------
// Layout constants — all values in mm (jsPDF default unit)
// ---------------------------------------------------------------------------
const PAGE_W      = 210; // A4 width
const PAGE_H      = 297; // A4 height
const MARGIN      = 20;
const CONTENT_W   = PAGE_W - MARGIN * 2;
const CENTER      = PAGE_W / 2;

// ---------------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------------

const drawDivider = (doc, y, color = [226, 232, 240]) => {
  doc.setDrawColor(...color);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
};

const sectionHeader = (doc, text, y) => {
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(text.toUpperCase(), MARGIN, y);
  return y + 5;
};

const bodyText = (doc, text, y, options = {}) => {
  const { color = [30, 41, 59], size = 11, align = 'left', x = MARGIN } = options;
  doc.setFontSize(size);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...color);
  doc.text(text, x, y, { align });
  return y + size * 0.45;
};

// ---------------------------------------------------------------------------
// generateDonationCertificate
//
// @param {Object[]} completedPickups  - Array of pickup docs for the full month
// @param {Object}   restaurantProfile - { name, city, uid }
// @param {number}   month             - 1–12
// @param {number}   year              - e.g. 2026
// @param {string}   logoBase64        - Optional base64 PNG of FoodBridge logo
// ---------------------------------------------------------------------------
export const generateDonationCertificate = (
  completedPickups,
  restaurantProfile,
  month,
  year,
  logoBase64 = null
) => {
  // ── 1. Aggregate data ───────────────────────────────────────────────────
  const totalDonations = completedPickups.length;

  const totalKg = completedPickups.reduce(
    (sum, p) => (p.unit?.toLowerCase() === 'kg' ? sum + Number(p.quantity || 0) : sum),
    0
  );

  const estimatedMeals = Math.floor(totalKg * KG_TO_MEALS_RATIO);

  const topTags = getTopDonatedTags(completedPickups)
    .slice(0, 5)
    .map((t) => t.tag);

  const ngoPartners = getNgoPartnerBreakdown(completedPickups)
    .map((n) => n.ngoName);

  const certId      = generateCertificateId(year, month);
  const generatedOn = new Date().toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric',
  });

  const monthLabel  = `${MONTH_NAMES[month]} ${year}`;

  // ── 2. Create PDF document ──────────────────────────────────────────────
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // ── 3. Background ───────────────────────────────────────────────────────
  // Light emerald wash at the top
  doc.setFillColor(236, 253, 245); // emerald-50
  doc.rect(0, 0, PAGE_W, 60, 'F');

  // Subtle border frame
  doc.setDrawColor(167, 243, 208); // emerald-200
  doc.setLineWidth(0.5);
  doc.rect(10, 10, PAGE_W - 20, PAGE_H - 20);

  // ── 4. Logo ─────────────────────────────────────────────────────────────
  let headerY = 22;

  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', CENTER - 20, headerY, 40, 14);
      headerY += 18;
    } catch {
      // Logo failed — fall through to text header
      headerY = drawTextLogo(doc, headerY);
    }
  } else {
    headerY = drawTextLogo(doc, headerY);
  }

  // ── 5. Certificate title ────────────────────────────────────────────────
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(5, 150, 105); // emerald-600
  doc.text('Certificate of Food Donation Impact', CENTER, headerY, { align: 'center' });
  headerY += 7;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text('Issued by FoodBridge · Reducing Food Waste, Feeding Communities', CENTER, headerY, { align: 'center' });
  headerY += 12;

  // ── 6. Restaurant name ──────────────────────────────────────────────────
  doc.setFillColor(209, 250, 229); // emerald-100
  doc.roundedRect(MARGIN, headerY, CONTENT_W, 14, 3, 3, 'F');

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(6, 78, 59); // emerald-900
  doc.text(restaurantProfile.name || 'Restaurant', CENTER, headerY + 9, { align: 'center' });
  headerY += 20;

  // ── 7. Period + certificate meta ────────────────────────────────────────
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105); // slate-600
  doc.text(`Period: ${monthLabel}`, MARGIN, headerY);
  doc.text(`Certificate ID: ${certId}`, PAGE_W - MARGIN, headerY, { align: 'right' });
  headerY += 5;
  doc.text(`Generated: ${generatedOn}`, MARGIN, headerY);
  headerY += 8;

  drawDivider(doc, headerY);
  headerY += 8;

  // ── 8. Impact summary ───────────────────────────────────────────────────
  headerY = sectionHeader(doc, 'Impact Summary', headerY);
  headerY += 2;

  // 2×2 grid of stat boxes
  const boxW = (CONTENT_W - 6) / 2;
  const boxH = 18;

  const statBoxes = [
    { label: 'Total Donations',    value: String(totalDonations)          },
    { label: 'Food Donated',       value: totalKg > 0 ? `${totalKg.toFixed(1)} kg` : 'Various units' },
    { label: 'Completed Pickups',  value: String(totalDonations)          },
    { label: 'Estimated Meals',    value: estimatedMeals > 0 ? String(estimatedMeals) : 'N/A'        },
  ];

  statBoxes.forEach((box, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx  = MARGIN + col * (boxW + 6);
    const by  = headerY + row * (boxH + 4);

    doc.setFillColor(248, 250, 252); // slate-50
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.3);
    doc.roundedRect(bx, by, boxW, boxH, 2, 2, 'FD');

    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(5, 150, 105); // emerald-600
    doc.text(box.value, bx + boxW / 2, by + 10, { align: 'center' });

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(box.label, bx + boxW / 2, by + 15.5, { align: 'center' });
  });

  headerY += 2 * (boxH + 4) + 6;

  drawDivider(doc, headerY);
  headerY += 8;

  // ── 9. Top donated categories ───────────────────────────────────────────
  headerY = sectionHeader(doc, 'Top Donated Categories', headerY);
  headerY += 3;

  if (topTags.length === 0) {
    headerY = bodyText(doc, 'No category tags recorded for this period.', headerY, {
      color: [148, 163, 184],
      size: 10,
    });
  } else {
    // Render as horizontal pills
    let pillX = MARGIN;
    const pillH = 7;
    topTags.forEach((tag) => {
      const pillW = doc.getTextWidth(tag) + 8;
      // Wrap to next line if needed
      if (pillX + pillW > PAGE_W - MARGIN) {
        pillX   = MARGIN;
        headerY += pillH + 3;
      }
      doc.setFillColor(209, 250, 229); // emerald-100
      doc.setDrawColor(167, 243, 208); // emerald-200
      doc.roundedRect(pillX, headerY - 5, pillW, pillH, 2, 2, 'FD');
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(6, 78, 59); // emerald-900
      doc.text(tag, pillX + pillW / 2, headerY - 0.5, { align: 'center' });
      pillX += pillW + 4;
    });
    headerY += pillH + 3;
  }

  headerY += 4;
  drawDivider(doc, headerY);
  headerY += 8;

  // ── 10. NGO partners ────────────────────────────────────────────────────
  headerY = sectionHeader(doc, 'NGO Partners This Month', headerY);
  headerY += 3;

  if (ngoPartners.length === 0) {
    headerY = bodyText(doc, 'No NGO partners recorded for this period.', headerY, {
      color: [148, 163, 184],
      size: 10,
    });
  } else {
    ngoPartners.forEach((name, i) => {
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 41, 59); // slate-800
      doc.text(`${i + 1}.  ${name}`, MARGIN + 4, headerY);
      headerY += 6;
    });
  }

  headerY += 4;
  drawDivider(doc, headerY);
  headerY += 10;

  // ── 11. Recognition message ─────────────────────────────────────────────
  doc.setFillColor(236, 253, 245); // emerald-50
  doc.setDrawColor(167, 243, 208);
  doc.roundedRect(MARGIN, headerY, CONTENT_W, 22, 3, 3, 'FD');

  doc.setFontSize(10);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(6, 78, 59); // emerald-900

  const recognition =
    `"This certificate recognizes the contribution of ${restaurantProfile.name || 'this restaurant'} ` +
    `toward reducing food waste and supporting communities through FoodBridge."`;

  // Wrap long text inside the box
  const wrapped = doc.splitTextToSize(recognition, CONTENT_W - 10);
  doc.text(wrapped, CENTER, headerY + 9, { align: 'center' });
  headerY += 28;

  // ── 12. QR placeholder (future) ─────────────────────────────────────────
  // Uncomment and replace with real QR base64 when verification is ready:
  // doc.addImage(qrBase64, 'PNG', PAGE_W - MARGIN - 20, headerY, 20, 20);
  // doc.setFontSize(7);
  // doc.text('Scan to verify', PAGE_W - MARGIN - 10, headerY + 22, { align: 'center' });

  // ── 13. Footer ───────────────────────────────────────────────────────────
  const footerY = PAGE_H - 16;
  drawDivider(doc, footerY - 4, [167, 243, 208]);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text('Generated by FoodBridge · foodbridge.app', CENTER, footerY, { align: 'center' });
  doc.text(`Certificate ID: ${certId}`, CENTER, footerY + 5, { align: 'center' });

  // ── 14. Save ─────────────────────────────────────────────────────────────
  const safeName = (restaurantProfile.name || 'Restaurant').replace(/[^a-zA-Z0-9]/g, '_');
  const mm       = String(month).padStart(2, '0');
  doc.save(`FoodBridge_Certificate_${safeName}_${year}_${mm}.pdf`);
};

// ---------------------------------------------------------------------------
// Text-only logo fallback — used when no base64 image is available
// Returns the new Y position after drawing
// ---------------------------------------------------------------------------
const drawTextLogo = (doc, y) => {
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(5, 150, 105); // emerald-600
  doc.text('🌱 FoodBridge', CENTER, y, { align: 'center' });
  return y + 10;
};