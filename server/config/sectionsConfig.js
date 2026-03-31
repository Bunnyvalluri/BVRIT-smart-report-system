// Server-side sections config (mirrors client/src/config/sections.js)
const SECTIONS = [
  { key: 'general_points', label: 'General Points', icon: '📋', color: '#6366f1' },
  { key: 'faculty_joined', label: 'Faculty Joined / Relieved', icon: '👥', color: '#10b981' },
  { key: 'faculty_achievements', label: 'Faculty Achievements', icon: '🏆', color: '#f59e0b' },
  { key: 'student_achievements', label: 'Student Achievements', icon: '🎓', color: '#3b82f6' },
  { key: 'department_achievements', label: 'Department Achievements', icon: '🏛️', color: '#8b5cf6' },
  { key: 'faculty_events', label: 'Faculty Events', icon: '📅', color: '#06b6d4' },
  { key: 'student_events', label: 'Student Events', icon: '🎉', color: '#ec4899' },
  { key: 'non_technical_events', label: 'Non-Technical Events', icon: '🎭', color: '#f97316' },
  { key: 'industry_visits', label: 'Industry Visits', icon: '🏭', color: '#84cc16' },
  { key: 'hackathons', label: 'Hackathons & Events Participation', icon: '💻', color: '#a855f7' },
  { key: 'faculty_certifications', label: 'Faculty Certifications', icon: '📜', color: '#0ea5e9' },
  { key: 'faculty_visits', label: 'Faculty Visits', icon: '🚶', color: '#14b8a6' },
  { key: 'patents', label: 'Patents', icon: '💡', color: '#eab308' },
  { key: 'vedic_programs', label: 'VEDIC Programs', icon: '🕉️', color: '#f472b6' },
  { key: 'placements', label: 'Placements', icon: '💼', color: '#22c55e' },
  { key: 'mous', label: 'MoUs', icon: '🤝', color: '#fb923c' },
  { key: 'skill_development', label: 'Skill Development Programs', icon: '🎯', color: '#e879f9' },
];

module.exports = { SECTIONS };
