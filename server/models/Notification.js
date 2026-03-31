const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipientUid: { type: String, required: true }, // Firebase UID
  senderUid: { type: String, default: 'system' },
  senderName: { type: String, default: 'System' },
  type: {
    type: String,
    enum: [
      'section_completed', 'entry_edited', 'entry_approved',
      'entry_rejected', 'week_created', 'deadline_alert',
      'missing_section', 'new_entry'
    ],
    required: true,
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  weekId: { type: mongoose.Schema.Types.ObjectId, ref: 'Week', default: null },
  entryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Entry', default: null },
  sectionType: { type: String, default: null },
  isRead: { type: Boolean, default: false },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

notificationSchema.index({ recipientUid: 1, isRead: 1 });
notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
