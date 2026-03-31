const mongoose = require('mongoose');

const weekSchema = new mongoose.Schema({
  title: { type: String, required: true },
  weekNumber: { type: Number, required: true },
  year: { type: Number, required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: { 
    type: String, 
    enum: ['active', 'closed', 'draft'], 
    default: 'active' 
  },
  createdBy: { type: String, ref: 'User' }, // Firebase UID
  description: { type: String, default: '' },
  academicYear: { type: String, default: '' },
  semester: { type: String, default: '' },
  sectionStatus: {
    general_points: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    faculty_joined: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    faculty_achievements: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    student_achievements: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    department_achievements: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    faculty_events: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    student_events: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    non_technical_events: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    industry_visits: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    hackathons: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    faculty_certifications: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    faculty_visits: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    patents: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    vedic_programs: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    placements: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    mous: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    skill_development: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
  },
}, { timestamps: true });

// Compound index to avoid duplicate week-year combos
weekSchema.index({ weekNumber: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Week', weekSchema);
