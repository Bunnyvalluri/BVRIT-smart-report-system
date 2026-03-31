const mongoose = require('mongoose');

const versionSchema = new mongoose.Schema({
  data: { type: mongoose.Schema.Types.Mixed, required: true },
  editedBy: { type: String }, // Firebase UID
  editedAt: { type: Date, default: Date.now },
  changeNote: { type: String, default: '' },
});

const entrySchema = new mongoose.Schema({
  weekId: { type: mongoose.Schema.Types.ObjectId, ref: 'Week', required: true },
  sectionType: {
    type: String,
    enum: [
      'general_points', 'faculty_joined', 'faculty_achievements',
      'student_achievements', 'department_achievements', 'faculty_events',
      'student_events', 'non_technical_events', 'industry_visits',
      'hackathons', 'faculty_certifications', 'faculty_visits',
      'patents', 'vedic_programs', 'placements', 'mous', 'skill_development'
    ],
    required: true,
  },
  data: { type: mongoose.Schema.Types.Mixed, required: true },
  status: {
    type: String,
    enum: ['draft', 'submitted', 'approved', 'rejected'],
    default: 'draft',
  },
  createdBy: { type: String, required: true }, // Firebase UID
  createdByName: { type: String, default: '' },
  department: { type: String, default: '' },
  reviewedBy: { type: String, default: null }, // Firebase UID
  reviewedAt: { type: Date, default: null },
  reviewNote: { type: String, default: '' },
  versions: [versionSchema],
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

entrySchema.index({ weekId: 1, sectionType: 1 });
entrySchema.index({ createdBy: 1 });
entrySchema.index({ status: 1 });

module.exports = mongoose.model('Entry', entrySchema);
