export const SECTIONS = [
  { key: 'general_points', label: 'General Points', icon: '📋', color: '#6366f1',
    fields: [
      { name: 'point', label: 'Point / Activity', type: 'textarea', required: true },
      { name: 'category', label: 'Category', type: 'select', options: ['Academic', 'Administrative', 'Research', 'Outreach', 'Other'], required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'remarks', label: 'Remarks', type: 'text' },
    ]
  },
  { key: 'faculty_joined', label: 'Faculty Joined / Relieved', icon: '👥', color: '#10b981',
    fields: [
      { name: 'faculty_name', label: 'Faculty Name', type: 'text', required: true },
      { name: 'designation', label: 'Designation', type: 'text', required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'type', label: 'Type', type: 'select', options: ['Joined', 'Relieved'], required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'remarks', label: 'Remarks', type: 'text' },
    ]
  },
  { key: 'faculty_achievements', label: 'Faculty Achievements', icon: '🏆', color: '#f59e0b',
    fields: [
      { name: 'faculty_name', label: 'Faculty Name', type: 'text', required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'achievement', label: 'Achievement', type: 'textarea', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'level', label: 'Level', type: 'select', options: ['Institutional', 'State', 'National', 'International'], required: true },
    ]
  },
  { key: 'student_achievements', label: 'Student Achievements', icon: '🎓', color: '#3b82f6',
    fields: [
      { name: 'student_name', label: 'Student Name', type: 'text', required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'year', label: 'Year', type: 'select', options: ['I', 'II', 'III', 'IV'], required: true },
      { name: 'achievement', label: 'Achievement', type: 'textarea', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'level', label: 'Level', type: 'select', options: ['Institutional', 'State', 'National', 'International'], required: true },
    ]
  },
  { key: 'department_achievements', label: 'Department Achievements', icon: '🏛️', color: '#8b5cf6',
    fields: [
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'achievement', label: 'Achievement', type: 'textarea', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'level', label: 'Level', type: 'select', options: ['Institutional', 'State', 'National', 'International'], required: true },
      { name: 'award_given_by', label: 'Award Given By', type: 'text' },
    ]
  },
  { key: 'faculty_events', label: 'Faculty Events', icon: '📅', color: '#06b6d4',
    fields: [
      { name: 'event_name', label: 'Event Name', type: 'text', required: true },
      { name: 'event_type', label: 'Event Type', type: 'select', options: ['FDP', 'Workshop', 'Seminar', 'Conference', 'Training', 'Webinar', 'Other'], required: true },
      { name: 'faculty_name', label: 'Faculty Name(s)', type: 'text', required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'venue', label: 'Venue / Platform', type: 'text', required: true },
      { name: 'organizer', label: 'Organizer', type: 'text' },
    ]
  },
  { key: 'student_events', label: 'Student Events', icon: '🎉', color: '#ec4899',
    fields: [
      { name: 'event_name', label: 'Event Name', type: 'text', required: true },
      { name: 'event_type', label: 'Event Type', type: 'select', options: ['Technical', 'Cultural', 'Sports', 'Workshop', 'Seminar', 'Other'], required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'participants', label: 'No. of Participants', type: 'number', required: true },
      { name: 'venue', label: 'Venue', type: 'text', required: true },
      { name: 'outcome', label: 'Outcome', type: 'text' },
    ]
  },
  { key: 'non_technical_events', label: 'Non-Technical Events', icon: '🎭', color: '#f97316',
    fields: [
      { name: 'event_name', label: 'Event Name', type: 'text', required: true },
      { name: 'event_type', label: 'Event Type', type: 'select', options: ['Cultural', 'Sports', 'Social', 'Awareness', 'NSS', 'NCC', 'Other'], required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'participants', label: 'No. of Participants', type: 'number', required: true },
      { name: 'coordinator', label: 'Coordinator', type: 'text' },
    ]
  },
  { key: 'industry_visits', label: 'Industry Visits', icon: '🏭', color: '#84cc16',
    fields: [
      { name: 'company_name', label: 'Company Name', type: 'text', required: true, autofill: true },
      { name: 'location', label: 'Location', type: 'text', required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'students_count', label: 'No. of Students', type: 'number', required: true },
      { name: 'faculty_coordinator', label: 'Faculty Coordinator', type: 'text', required: true },
      { name: 'objective', label: 'Objective', type: 'textarea' },
    ]
  },
  { key: 'hackathons', label: 'Hackathons & Events Participation', icon: '💻', color: '#a855f7',
    fields: [
      { name: 'event_name', label: 'Event / Hackathon Name', type: 'text', required: true },
      { name: 'organizer', label: 'Organizer', type: 'text', required: true, autofill: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'students_count', label: 'No. of Students', type: 'number', required: true },
      { name: 'result', label: 'Result / Position', type: 'text' },
      { name: 'level', label: 'Level', type: 'select', options: ['Institutional', 'State', 'National', 'International'] },
    ]
  },
  { key: 'faculty_certifications', label: 'Faculty Certifications', icon: '📜', color: '#0ea5e9',
    fields: [
      { name: 'faculty_name', label: 'Faculty Name', type: 'text', required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'certification_name', label: 'Certification Name', type: 'text', required: true },
      { name: 'issuing_authority', label: 'Issuing Authority', type: 'text', required: true, autofill: true },
      { name: 'date', label: 'Completion Date', type: 'date', required: true },
      { name: 'duration', label: 'Duration', type: 'text' },
      { name: 'score', label: 'Score / Grade', type: 'text' },
    ]
  },
  { key: 'faculty_visits', label: 'Faculty Visits', icon: '🚶', color: '#14b8a6',
    fields: [
      { name: 'faculty_name', label: 'Faculty Name', type: 'text', required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'institution_company', label: 'Institution / Company', type: 'text', required: true, autofill: true },
      { name: 'purpose', label: 'Purpose', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'outcome', label: 'Outcome', type: 'textarea' },
    ]
  },
  { key: 'patents', label: 'Patents', icon: '💡', color: '#eab308',
    fields: [
      { name: 'title', label: 'Patent Title', type: 'text', required: true },
      { name: 'inventors', label: 'Inventors', type: 'text', required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'application_number', label: 'Application Number', type: 'text' },
      { name: 'filing_date', label: 'Filing Date', type: 'date', required: true },
      { name: 'status', label: 'Status', type: 'select', options: ['Filed', 'Published', 'Granted', 'Rejected'], required: true },
      { name: 'type', label: 'Type', type: 'select', options: ['Utility', 'Design', 'Plant', 'Software'] },
    ]
  },
  { key: 'vedic_programs', label: 'VEDIC Programs', icon: '🕉️', color: '#f472b6',
    fields: [
      { name: 'program_name', label: 'Program Name', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'participants', label: 'No. of Participants', type: 'number', required: true },
      { name: 'coordinator', label: 'Coordinator', type: 'text', required: true },
      { name: 'description', label: 'Description', type: 'textarea' },
    ]
  },
  { key: 'placements', label: 'Placements', icon: '💼', color: '#22c55e',
    fields: [
      { name: 'student_name', label: 'Student Name', type: 'text', required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'company', label: 'Company', type: 'text', required: true, autofill: true },
      { name: 'role', label: 'Role / Designation', type: 'text', required: true },
      { name: 'package_lpa', label: 'Package (LPA)', type: 'number', required: true },
      { name: 'date', label: 'Offer Date', type: 'date', required: true },
      { name: 'placement_type', label: 'Type', type: 'select', options: ['On-Campus', 'Off-Campus', 'LOR', 'Internship'], required: true },
    ]
  },
  { key: 'mous', label: 'MoUs', icon: '🤝', color: '#fb923c',
    fields: [
      { name: 'organization', label: 'Organization / Company', type: 'text', required: true, autofill: true },
      { name: 'purpose', label: 'Purpose', type: 'textarea', required: true },
      { name: 'date', label: 'Signing Date', type: 'date', required: true },
      { name: 'duration', label: 'Duration', type: 'text' },
      { name: 'department', label: 'Department', type: 'text' },
      { name: 'signatories', label: 'Signatories', type: 'text' },
    ]
  },
  { key: 'skill_development', label: 'Skill Development Programs', icon: '🎯', color: '#e879f9',
    fields: [
      { name: 'program_name', label: 'Program Name', type: 'text', required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'participants', label: 'No. of Students', type: 'number', required: true },
      { name: 'trainer', label: 'Trainer / Agency', type: 'text', required: true, autofill: true },
      { name: 'skills', label: 'Skills Covered', type: 'textarea', required: true },
      { name: 'duration_hours', label: 'Duration (Hours)', type: 'number' },
    ]
  },
];

export const SECTION_MAP = Object.fromEntries(SECTIONS.map(s => [s.key, s]));

export const STATUS_COLORS = {
  pending: { bg: '#1e293b', text: '#94a3b8', border: '#334155', badge: 'pending' },
  in_progress: { bg: '#1c1917', text: '#fb923c', border: '#78350f', badge: 'in-progress' },
  completed: { bg: '#052e16', text: '#4ade80', border: '#14532d', badge: 'completed' },
};

export const ROLE_COLORS = {
  admin: '#a855f7',
  coordinator: '#3b82f6',
  faculty: '#10b981',
};
