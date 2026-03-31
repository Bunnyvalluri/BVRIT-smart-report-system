const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const { verifyFirebaseToken, requireRole } = require('../middleware/auth');

// GET /api/weeks — list all weeks (authenticated)
router.get('/', verifyFirebaseToken, async (req, res) => {
  try {
    const snapshot = await db.collection('weeks').orderBy('startDate', 'desc').get();
    const weeks = snapshot.docs.map(doc => ({ _id: doc.id, ...doc.data() }));
    res.json({ success: true, weeks });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/weeks/active
router.get('/active', verifyFirebaseToken, async (req, res) => {
  try {
    const snapshot = await db.collection('weeks')
      .where('status', '==', 'active')
      .orderBy('startDate', 'desc')
      .limit(1)
      .get();
    if (snapshot.empty) return res.json({ success: true, week: null });
    const week = { _id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
    res.json({ success: true, week });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/weeks/:id — single week with section entry counts
router.get('/:id', verifyFirebaseToken, async (req, res) => {
  try {
    const doc = await db.collection('weeks').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Week not found' });

    const week = { _id: doc.id, ...doc.data() };

    const entriesSnap = await db.collection('entries')
      .where('weekId', '==', week._id)
      .where('isDeleted', '==', false)
      .get();

    const statsMap = {};
    entriesSnap.forEach(e => {
      const data = e.data();
      if (!statsMap[data.sectionType]) statsMap[data.sectionType] = { count: 0, statuses: [] };
      statsMap[data.sectionType].count++;
      statsMap[data.sectionType].statuses.push(data.status);
    });

    const entryCounts = Object.entries(statsMap).map(([type, stats]) => ({
      _id: type, ...stats
    }));

    res.json({ success: true, week, entryCounts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/weeks — admin only
router.post('/', ...requireRole(['admin']), async (req, res) => {
  try {
    const { title, weekNumber, year, startDate, endDate, description, academicYear, semester } = req.body;

    if (!title || !weekNumber || !year || !startDate || !endDate) {
      return res.status(400).json({ success: false, message: 'title, weekNumber, year, startDate, endDate are required' });
    }

    // Check duplicate week number in same year
    const dupe = await db.collection('weeks')
      .where('year', '==', parseInt(year))
      .where('weekNumber', '==', parseInt(weekNumber))
      .get();
    if (!dupe.empty) {
      return res.status(409).json({ success: false, message: `Week ${weekNumber} for year ${year} already exists` });
    }

    const newWeek = {
      title,
      weekNumber: parseInt(weekNumber),
      year: parseInt(year),
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
      description: description || '',
      academicYear: academicYear || '',
      semester: semester || '',
      status: 'upcoming',
      sectionStatus: {},
      createdBy: req.user.uid,
      createdAt: new Date().toISOString(),
    };

    const docRef = await db.collection('weeks').add(newWeek);
    const week = { _id: docRef.id, ...newWeek };

    req.io?.emit('week:created', week);
    res.status(201).json({ success: true, week });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/weeks/:id — admin only
router.put('/:id', ...requireRole(['admin']), async (req, res) => {
  try {
    const docRef = db.collection('weeks').doc(req.params.id);
    const doc = await docRef.get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Week not found' });

    const updates = { ...req.body, updatedAt: new Date().toISOString() };
    delete updates._id; // don't overwrite ID

    await docRef.update(updates);
    const updated = await docRef.get();
    const week = { _id: updated.id, ...updated.data() };

    req.io?.emit('week:updated', week);
    res.json({ success: true, week });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/weeks/:id — admin only
router.delete('/:id', ...requireRole(['admin']), async (req, res) => {
  try {
    const weekId = req.params.id;
    const doc = await db.collection('weeks').doc(weekId).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Week not found' });

    // Soft-delete all entries in this week
    const entriesSnap = await db.collection('entries').where('weekId', '==', weekId).get();
    for (const entryDoc of entriesSnap.docs) {
      await entryDoc.ref.update({ isDeleted: true });
    }

    // Delete the week
    await db.collection('weeks').doc(weekId).delete();

    req.io?.emit('week:deleted', { weekId });
    res.json({ success: true, message: 'Week and all entries deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
