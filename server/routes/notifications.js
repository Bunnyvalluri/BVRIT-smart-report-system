const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const { verifyFirebaseToken } = require('../middleware/auth');

// All notification routes require auth
router.use(verifyFirebaseToken);

// GET /api/notifications
router.get('/', async (req, res) => {
  try {
    const snap = await db.collection('notifications')
      .where('recipientUid', '==', req.user.uid)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();

    const notifications = snap.docs.map(doc => ({ _id: doc.id, ...doc.data() }));
    res.json({ success: true, notifications });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/notifications/read-all — must be before /:id/read
router.put('/read-all', async (req, res) => {
  try {
    const snap = await db.collection('notifications')
      .where('recipientUid', '==', req.user.uid)
      .where('isRead', '==', false)
      .get();

    for (const doc of snap.docs) {
      await doc.ref.update({ isRead: true });
    }

    res.json({ success: true, message: 'All marked as read' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', async (req, res) => {
  try {
    const ref = db.collection('notifications').doc(req.params.id);
    await ref.update({ isRead: true });
    const doc = await ref.get();
    res.json({ success: true, notification: { _id: doc.id, ...doc.data() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/notifications — create a notification (admin/coordinator)
router.post('/', async (req, res) => {
  try {
    const { recipientUid, message, type, link } = req.body;
    const notif = {
      recipientUid,
      message,
      type: type || 'info',
      link: link || null,
      isRead: false,
      createdBy: req.user.uid,
      createdAt: new Date().toISOString(),
    };
    const ref = await db.collection('notifications').add(notif);
    const created = { _id: ref.id, ...notif };

    // Push via socket if recipient is online
    req.io?.emit('notification:received', created);

    res.status(201).json({ success: true, notification: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
