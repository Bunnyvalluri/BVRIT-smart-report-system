const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const { requireRole } = require('../middleware/auth');

// Get all users
router.get('/', requireRole(['admin']), async (req, res, next) => {
  try {
    const usersSnapshot = await db.collection('users').orderBy('createdAt', 'desc').get();
    const users = [];
    usersSnapshot.forEach(doc => {
      users.push({ _id: doc.id, uid: doc.id, ...doc.data() });
    });
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
});

// Update role
router.put('/:uid/role', requireRole(['admin']), async (req, res, next) => {
  try {
    const { uid } = req.params;
    const { role } = req.body;
    if (!['admin', 'coordinator', 'faculty'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }
    
    await db.collection('users').doc(uid).update({ role, updatedAt: new Date().toISOString() });
    res.json({ success: true, message: 'Role updated successfully' });
  } catch (err) {
    next(err);
  }
});

// Toggle user active status
router.put('/:uid/toggle', requireRole(['admin']), async (req, res, next) => {
  try {
    const { uid } = req.params;
    const docRef = db.collection('users').doc(uid);
    const doc = await docRef.get();
    
    if (!doc.exists) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    const isActive = doc.data().isActive !== false; // true if missing or true
    await docRef.update({ isActive: !isActive, updatedAt: new Date().toISOString() });
    
    res.json({ success: true, isActive: !isActive });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
