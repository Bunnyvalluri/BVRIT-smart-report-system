const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const { verifyFirebaseToken } = require('../middleware/auth');
const { SECTIONS } = require('../config/sectionsConfig');

router.get('/:weekId', verifyFirebaseToken, async (req, res) => {
  try {
    const { weekId } = req.params;

    const weekDoc = await db.collection('weeks').doc(weekId).get();
    const week = weekDoc.exists ? { _id: weekDoc.id, ...weekDoc.data() } : null;

    const snapshot = await db.collection('entries')
      .where('weekId', '==', weekId)
      .where('isDeleted', '==', false)
      .get();
    const entries = snapshot.docs.map(doc => ({ _id: doc.id, ...doc.data() }));

    let approved = 0, rejected = 0, pending = 0;
    const statsMap = {};
    const facultyMap = {};
    const dailyMap = {};

    entries.forEach(e => {
      if (e.status === 'approved') approved++;
      else if (e.status === 'rejected') rejected++;
      else pending++;

      // Section stats
      if (!statsMap[e.sectionType]) {
        statsMap[e.sectionType] = { total: 0, approved: 0, rejected: 0, pending: 0 };
      }
      statsMap[e.sectionType].total++;
      if (e.status === 'approved') statsMap[e.sectionType].approved++;
      else if (e.status === 'rejected') statsMap[e.sectionType].rejected++;
      else statsMap[e.sectionType].pending++;

      // Faculty leaderboard
      if (e.createdBy) {
        if (!facultyMap[e.createdBy]) {
          facultyMap[e.createdBy] = {
            uid: e.createdBy,
            name: e.createdByName || 'Unknown',
            count: 0,
            approved: 0,
            sections: new Set(),
          };
        }
        facultyMap[e.createdBy].count++;
        if (e.status === 'approved') facultyMap[e.createdBy].approved++;
        facultyMap[e.createdBy].sections.add(e.sectionType);
      }

      // Daily activity (last 7 days)
      if (e.createdAt) {
        const dateKey = new Date(e.createdAt).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });
        dailyMap[dateKey] = (dailyMap[dateKey] || 0) + 1;
      }
    });

    // Build section stats with all 17 sections
    const sectionStats = SECTIONS.map(sec => {
      const s = statsMap[sec.key] || { total: 0, approved: 0, rejected: 0, pending: 0 };
      const sectionStatus = week?.sectionStatus?.[sec.key] || 'pending';
      const completionPct = s.total > 0 ? Math.round((s.approved / s.total) * 100) : 0;
      return {
        section: sec.key,
        label: sec.label,
        icon: sec.icon,
        color: sec.color,
        status: sectionStatus,
        ...s,
        completionPct,
      };
    });

    const sectionsCompleted = sectionStats.filter(s => s.status === 'completed').length;
    const sectionsInProgress = sectionStats.filter(s => s.status === 'in_progress').length;
    const sectionsPending = 17 - sectionsCompleted - sectionsInProgress;
    const overallCompletion = Math.round((sectionsCompleted / 17) * 100);

    const facultyContributions = Object.values(facultyMap)
      .map(f => ({ ...f, sectionCount: f.sections.size, sections: undefined }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Daily activity — last 7 days
    const dailyActivity = Object.entries(dailyMap)
      .map(([label, count]) => ({ label, count }))
      .slice(-7);

    res.json({
      success: true,
      overview: {
        totalEntries: entries.length,
        approvedEntries: approved,
        rejectedEntries: rejected,
        pendingEntries: pending,
        sectionsCompleted,
        sectionsInProgress,
        sectionsPending,
        overallCompletion,
        totalFaculty: Object.keys(facultyMap).length,
      },
      sectionStats,
      facultyContributions,
      dailyActivity,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
