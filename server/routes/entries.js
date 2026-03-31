const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const { verifyFirebaseToken, requireRole } = require('../middleware/auth');

const getDocs = (snapshot) => snapshot.docs.map(doc => ({ _id: doc.id, ...doc.data() }));

// GET /api/entries/:weekId/:sectionType  — public within app
router.get('/:weekId/:sectionType', verifyFirebaseToken, async (req, res) => {
  try {
    const { weekId, sectionType } = req.params;
    const snap = await db.collection('entries')
      .where('weekId', '==', weekId)
      .where('sectionType', '==', sectionType)
      .where('isDeleted', '==', false)
      .get();

    const entries = getDocs(snap);
    entries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ success: true, entries });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/entries/suggestions/:fieldName
router.get('/suggestions/:fieldName', verifyFirebaseToken, async (req, res) => {
  try {
    const { fieldName } = req.params;
    const { q } = req.query;
    if (!q || q.length < 2) return res.json({ success: true, suggestions: [] });

    const snap = await db.collection('entries').limit(100).get();
    const values = new Set();
    snap.docs.forEach(doc => {
      const val = doc.data()?.data?.[fieldName];
      if (val && typeof val === 'string' && val.toLowerCase().includes(q.toLowerCase())) {
        values.add(val);
      }
    });

    res.json({ success: true, suggestions: [...values].slice(0, 8) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/entries — Create entry
router.post('/', verifyFirebaseToken, async (req, res) => {
  try {
    const { weekId, sectionType, data } = req.body;

    const weekSnap = await db.collection('weeks').doc(weekId).get();
    if (!weekSnap.exists) return res.status(404).json({ success: false, message: 'Week not found' });
    if (weekSnap.data().status === 'closed' && req.user.role === 'faculty') {
      return res.status(400).json({ success: false, message: 'Week is closed for new entries' });
    }

    const newEntry = {
      weekId,
      sectionType,
      data,
      createdBy: req.user.uid,
      createdByName: req.user.displayName || req.user.email || 'Unknown',
      status: req.user.role !== 'faculty' ? 'approved' : 'submitted',
      isDeleted: false,
      versions: [],
      createdAt: new Date().toISOString(),
    };

    const ref = await db.collection('entries').add(newEntry);
    const entry = { _id: ref.id, ...newEntry };

    // Update section status on the week
    const sectionStatus = weekSnap.data().sectionStatus || {};
    if (!sectionStatus[sectionType] || sectionStatus[sectionType] === 'pending') {
      sectionStatus[sectionType] = 'in_progress';
      await db.collection('weeks').doc(weekId).update({ sectionStatus });
    }

    req.io?.to(`week:${weekId}`).emit('entry:new', entry);
    res.status(201).json({ success: true, entry });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/entries/:id — Update entry
router.put('/:id', verifyFirebaseToken, async (req, res) => {
  try {
    const { data } = req.body;
    const ref = db.collection('entries').doc(req.params.id);
    const doc = await ref.get();

    if (!doc.exists) return res.status(404).json({ success: false, message: 'Entry not found' });
    const entry = doc.data();

    if (req.user.role === 'faculty' && entry.createdBy !== req.user.uid) {
      return res.status(403).json({ success: false, message: 'You can only edit your own entries' });
    }

    const oldVersion = { data: entry.data, editedAt: new Date().toISOString(), editedBy: req.user.uid };
    const versions = [...(entry.versions || []), oldVersion];

    const updates = {
      data,
      status: req.user.role !== 'faculty' ? 'approved' : 'submitted',
      updatedAt: new Date().toISOString(),
      versions,
    };

    await ref.update(updates);
    const updated = await ref.get();
    const result = { _id: updated.id, ...updated.data() };

    req.io?.to(`week:${entry.weekId}`).emit('entry:updated', { entry: result, updatedBy: req.user.uid });
    res.json({ success: true, entry: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/entries/:id
router.delete('/:id', verifyFirebaseToken, async (req, res) => {
  try {
    const ref = db.collection('entries').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Entry not found' });
    const entry = doc.data();

    if (req.user.role === 'faculty' && entry.createdBy !== req.user.uid) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    await ref.update({ isDeleted: true });
    req.io?.to(`week:${entry.weekId}`).emit('entry:deleted', { entryId: req.params.id, weekId: entry.weekId });
    res.json({ success: true, message: 'Entry deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/entries/:id/review — admin/coordinator only
router.put('/:id/review', ...requireRole(['admin', 'coordinator']), async (req, res) => {
  try {
    const { status, reviewNote } = req.body;
    const ref = db.collection('entries').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Entry not found' });

    await ref.update({
      status,
      reviewNote: reviewNote || '',
      reviewedBy: req.user.uid,
      reviewedAt: new Date().toISOString(),
    });

    const updated = await ref.get();
    const entry = { _id: updated.id, ...updated.data() };

    // Update week section status if all reviewed
    const weekId = doc.data().weekId;
    const sectionType = doc.data().sectionType;
    const snap = await db.collection('entries')
      .where('weekId', '==', weekId)
      .where('sectionType', '==', sectionType)
      .where('isDeleted', '==', false)
      .get();

    const allApproved = snap.docs.every(d => d.data().status === 'approved');
    if (allApproved && snap.docs.length > 0) {
      const weekDoc = await db.collection('weeks').doc(weekId).get();
      const sectionStatus = weekDoc.data()?.sectionStatus || {};
      sectionStatus[sectionType] = 'completed';
      await db.collection('weeks').doc(weekId).update({ sectionStatus });
    }

    req.io?.to(`week:${weekId}`).emit('entry:reviewed', { entry });
    res.json({ success: true, entry });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/entries/:id/rollback/:versionIndex
router.put('/:id/rollback/:versionIndex', verifyFirebaseToken, async (req, res) => {
  try {
    const ref = db.collection('entries').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Entry not found' });

    const entry = doc.data();
    const vIdx = parseInt(req.params.versionIndex);
    const version = entry.versions?.[vIdx];
    if (!version) return res.status(404).json({ success: false, message: 'Version not found' });

    await ref.update({ data: version.data, updatedAt: new Date().toISOString() });
    const updated = await ref.get();
    res.json({ success: true, entry: { _id: updated.id, ...updated.data() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
