import { useEffect, useState } from 'react';
import api from '../services/api';
import { SECTIONS } from '../config/sections';
import toast from 'react-hot-toast';

export default function ReportPreviewPage() {
  const [weeks, setWeeks] = useState([]);
  const [activeWeek, setActiveWeek] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => { loadWeeks(); }, []);

  const loadWeeks = async () => {
    try {
      const res = await api.get('/weeks');
      setWeeks(res.data.weeks);
      const w = res.data.weeks.find(w => w.status === 'active') || res.data.weeks[0];
      if (w) { setActiveWeek(w); loadPreview(w._id); }
    } finally { setLoading(false); }
  };

  const loadPreview = async (weekId) => {
    setLoading(true);
    try {
      const res = await api.get(`/reports/preview/${weekId}`);
      setReportData(res.data);
    } catch { toast.error('Failed to load preview'); }
    finally { setLoading(false); }
  };

  const generatePDF = async () => {
    if (!activeWeek) return;
    setGenerating(true);
    try {
      const res = await api.post(`/reports/generate/${activeWeek._id}`, {}, { responseType: 'arraybuffer' });
      const contentType = res.headers['content-type'];
      const blob = new Blob([res.data], { type: contentType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const ext = contentType.includes('pdf') ? 'pdf' : 'html';
      link.download = `weekly-report-W${activeWeek.weekNumber}-${activeWeek.year}.${ext}`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success('Report downloaded!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Report generation failed');
    } finally { setGenerating(false); }
  };

  const hasData = reportData?.sections && Object.values(reportData.sections).some(s => s.length > 0);

  return (
    <div className="page">
      <div className="page-header">
        <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12}}>
          <div>
            <h1>📄 Report Preview</h1>
            <p>Live preview of the weekly report — only approved entries are shown</p>
          </div>
          <button
            className="btn btn-submit"
            onClick={generatePDF}
            disabled={generating || !hasData}
            style={{display:'flex', alignItems:'center', gap:8}}
          >
            {generating ? '⏳ Generating...' : '⬇️ Download PDF'}
          </button>
        </div>
      </div>

      {/* Week selector */}
      <div className="week-selector">
        {weeks.map(w => (
          <button key={w._id} className={`week-pill ${activeWeek?._id===w._id?'active':''}`}
            onClick={() => { setActiveWeek(w); loadPreview(w._id); }}>
            W{w.weekNumber} {w.year}
          </button>
        ))}
      </div>

      {loading && <div className="loading-screen" style={{height:'40vh'}}><div className="loading-spinner"/></div>}

      {!loading && !hasData && (
        <div className="empty-state">
          <div className="empty-icon">📄</div>
          <h3>No approved entries</h3>
          <p>Only approved entries appear in the report. Ask coordinators to review submissions.</p>
        </div>
      )}

      {!loading && hasData && reportData && (
        <div style={{background:'var(--bg-card)', borderRadius:'var(--radius-lg)', padding:24, border:'1px solid var(--border)'}}>
          {/* Report Header */}
          <div className="report-preview">
            <div style={{textAlign:'center', padding:'20px 0', borderBottom:'3px solid #1a237e', marginBottom:20}}>
              <h1 style={{color:'#1a237e', fontSize:'1.3rem', marginBottom:4}}>📊 Weekly Academic Report</h1>
              <h2 style={{color:'#283593', fontSize:'1rem', fontWeight:500}}>{reportData.week.title}</h2>
              <div className="report-meta">
                <span><strong>Week:</strong> {reportData.week.weekNumber}, {reportData.week.year}</span>
                <span><strong>Period:</strong> {new Date(reportData.week.startDate).toLocaleDateString()} – {new Date(reportData.week.endDate).toLocaleDateString()}</span>
                <span><strong>Academic Year:</strong> {reportData.week.academicYear || 'N/A'}</span>
                <span><strong>Semester:</strong> {reportData.week.semester || 'N/A'}</span>
              </div>
            </div>

            {SECTIONS.map(sec => {
              const sectionEntries = reportData.sections[sec.key] || [];
              if (sectionEntries.length === 0) return null;
              return (
                <div key={sec.key} className="report-section" style={{marginBottom:28}}>
                  <h2 style={{background:'#1a237e', color:'white', padding:'8px 14px', borderRadius:'4px 4px 0 0', fontSize:'0.9rem', margin:0}}>
                    {sec.icon} {sec.label}
                  </h2>
                  <table className="preview-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        {sec.fields.map(f => <th key={f.name}>{f.label}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {sectionEntries.map((entry, i) => (
                        <tr key={i}>
                          <td>{i+1}</td>
                          {sec.fields.map(f => <td key={f.name}>{entry[f.name] || '—'}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}

            <div style={{textAlign:'center', paddingTop:20, borderTop:'1px solid #eee', fontSize:'0.75rem', color:'#888'}}>
              Generated: {new Date().toLocaleDateString()} | Smart Collaborative Weekly Report Management System
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
