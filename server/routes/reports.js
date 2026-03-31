const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const { verifyFirebaseToken, requireRole } = require('../middleware/auth');
const { SECTIONS } = require('../config/sectionsConfig');

// GET /api/reports/preview/:weekId
router.get('/preview/:weekId', verifyFirebaseToken, async (req, res) => {
  try {
    const { weekId } = req.params;

    const weekDoc = await db.collection('weeks').doc(weekId).get();
    if (!weekDoc.exists) return res.status(404).json({ success: false, message: 'Week not found' });
    const week = { _id: weekDoc.id, ...weekDoc.data() };

    const snap = await db.collection('entries')
      .where('weekId', '==', weekId)
      .where('status', '==', 'approved')
      .where('isDeleted', '==', false)
      .get();

    // Group by sectionType
    const sections = {};
    SECTIONS.forEach(s => { sections[s.key] = []; });

    snap.docs.forEach(doc => {
      const entry = { _id: doc.id, ...doc.data() };
      if (!sections[entry.sectionType]) sections[entry.sectionType] = [];
      sections[entry.sectionType].push(entry.data || {});
    });

    res.json({ success: true, week, sections });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/reports/generate/:weekId
router.post('/generate/:weekId', ...requireRole(['admin', 'coordinator']), async (req, res) => {
  try {
    const { weekId } = req.params;

    const weekDoc = await db.collection('weeks').doc(weekId).get();
    if (!weekDoc.exists) return res.status(404).json({ success: false, message: 'Week not found' });
    const week = { _id: weekDoc.id, ...weekDoc.data() };

    const snap = await db.collection('entries')
      .where('weekId', '==', weekId)
      .where('status', '==', 'approved')
      .where('isDeleted', '==', false)
      .get();

    const sections = {};
    SECTIONS.forEach(s => { sections[s.key] = []; });
    snap.docs.forEach(doc => {
      const entry = { _id: doc.id, ...doc.data() };
      if (!sections[entry.sectionType]) sections[entry.sectionType] = [];
      sections[entry.sectionType].push(entry.data || {});
    });

    // Build HTML for PDF
    const sectionHtml = SECTIONS.map(sec => {
      const entries = sections[sec.key] || [];
      if (!entries.length) return '';
      const fields = Object.keys(entries[0]);
      return `
        <div class="report-section">
          <h2>${sec.icon} ${sec.label}</h2>
          <table>
            <thead><tr><th>#</th>${fields.map(f => `<th>${f.replace(/_/g, ' ')}</th>`).join('')}</tr></thead>
            <tbody>
              ${entries.map((e, i) => `<tr><td>${i + 1}</td>${fields.map(f => `<td>${e[f] || '—'}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
    }).join('');

    const html = `
      <!DOCTYPE html><html><head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; color: #333; font-size: 12px; }
          h1 { color: #1a237e; border-bottom: 2px solid #1a237e; padding-bottom: 10px; font-size: 20px; }
          h2 { background: #1a237e; color: white; padding: 8px 12px; font-size: 13px; margin-top: 24px; border-radius: 4px; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 11px; }
          th { background: #e3f2fd; color: #1a237e; text-align: left; padding: 8px; border: 1px solid #ccc; text-transform: capitalize; }
          td { padding: 7px 8px; border: 1px solid #ddd; }
          tr:nth-child(even) { background: #f8f9fa; }
          .header { text-align: center; padding: 20px 0 30px; }
          .meta { display: flex; gap: 20px; justify-content: center; margin-top: 10px; font-size: 11px; color: #555; }
          .footer { text-align: center; margin-top: 40px; font-size: 10px; color: #888; border-top: 1px solid #ddd; padding-top: 10px; }
        </style>
      </head><body>
        <div class="header">
          <h1>📊 Weekly Academic Report</h1>
          <div style="font-size:15px;color:#283593;font-weight:600;">${week.title}</div>
          <div class="meta">
            <span><b>Week:</b> ${week.weekNumber}, ${week.year}</span>
            <span><b>Period:</b> ${new Date(week.startDate).toLocaleDateString()} – ${new Date(week.endDate).toLocaleDateString()}</span>
            ${week.academicYear ? `<span><b>AY:</b> ${week.academicYear}</span>` : ''}
            ${week.semester ? `<span><b>Semester:</b> ${week.semester}</span>` : ''}
          </div>
        </div>
        ${sectionHtml}
        <div class="footer">Generated: ${new Date().toLocaleDateString()} | Smart Collaborative Weekly Report Management System</div>
      </body></html>
    `;

    try {
      const puppeteer = require('puppeteer');
      const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });
      const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '20px', right: '20px', bottom: '20px', left: '20px' } });
      await browser.close();

      res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="Weekly_Report_W${week.weekNumber}_${week.year}.pdf"` });
      res.send(pdfBuffer);
    } catch (puppeteerErr) {
      // Puppeteer unavailable — send HTML for download instead
      res.set({ 'Content-Type': 'text/html', 'Content-Disposition': `attachment; filename="Weekly_Report_W${week.weekNumber}_${week.year}.html"` });
      res.send(html);
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
