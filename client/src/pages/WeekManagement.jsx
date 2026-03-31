import { useEffect, useState } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { getSocket } from '../services/socket';

const STATUS_COLORS = {
  active:   { bg: 'rgba(16,185,129,0.10)',  color: '#065f46',  border: 'rgba(16,185,129,0.25)',  dot: '#10b981' },
  upcoming: { bg: 'rgba(59,130,246,0.10)',  color: '#1e40af',  border: 'rgba(59,130,246,0.25)',  dot: '#3b82f6' },
  closed:   { bg: 'rgba(239,68,68,0.10)',   color: '#991b1b',  border: 'rgba(239,68,68,0.25)',   dot: '#ef4444' },
};

export default function WeekManagement() {
  const [weeks,    setWeeks]    = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form,     setForm]     = useState({ title:'', weekNumber:'', year: new Date().getFullYear(), startDate:'', endDate:'', description:'', academicYear:'', semester:'' });
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);

  useEffect(() => {
    loadWeeks();
    const s = getSocket();
    s.on('week:created', () => loadWeeks());
    s.on('week:updated', () => loadWeeks());
    s.on('week:deleted', () => loadWeeks());
    return () => { s.off('week:created'); s.off('week:updated'); s.off('week:deleted'); };
  }, []);

  const loadWeeks = async () => {
    try {
      const res = await api.get('/weeks');
      setWeeks(res.data.weeks || []);
    } finally { setLoading(false); }
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/weeks', form);
      toast.success('Week created!');
      setShowForm(false);
      setForm({ title:'', weekNumber:'', year: new Date().getFullYear(), startDate:'', endDate:'', description:'', academicYear:'', semester:'' });
      loadWeeks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create week');
    } finally { setSaving(false); }
  };

  const updateStatus = async (weekId, status) => {
    try {
      await api.put(`/weeks/${weekId}`, { status });
      toast.success(`Week ${status}!`);
      loadWeeks();
    } catch { toast.error('Failed to update status'); }
  };

  const deleteWeek = async (weekId) => {
    if (!window.confirm('Delete this week and ALL its entries? This cannot be undone.')) return;
    try {
      await api.delete(`/weeks/${weekId}`);
      toast.success('Week deleted');
      loadWeeks();
    } catch { toast.error('Delete failed'); }
  };

  const autoFillTitle = (wn, yr) => {
    if (wn && yr) setForm(f => ({ ...f, title: `Week ${wn} Report - ${yr}` }));
  };

  const totalEntries   = weeks.reduce((a, w) => a + (w.entryCount || 0), 0);
  const activeCount    = weeks.filter(w => w.status === 'active').length;
  const completedPct   = weeks.length > 0 ? Math.round((weeks.filter(w => w.status === 'closed').length / weeks.length) * 100) : 0;

  return (
    <div className="page">
      {/* ── HEADER ── */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:28, flexWrap:'wrap', gap:14 }}>
        <div>
          <h1 style={{ fontSize:'1.7rem', fontWeight:900, color:'#0f172a', marginBottom:4 }}>🗓️ Week Management</h1>
          <p style={{ color:'#64748b', fontSize:'.88rem' }}>Create and manage weekly reporting cycles for your institution</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowForm(s => !s)}
          style={{ gap:6 }}
        >
          {showForm ? '✕ Cancel' : '+ Create New Week'}
        </button>
      </div>

      {/* ── STAT CARDS ── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))', gap:16, marginBottom:28 }}>
        {[
          { label:'Total Weeks',  val: weeks.length,   icon:'📅', color:'#6366f1' },
          { label:'Active',       val: activeCount,    icon:'⚡', color:'#10b981' },
          { label:'Closed',       val: weeks.filter(w=>w.status==='closed').length, icon:'🔒', color:'#ef4444' },
          { label:'Upcoming',     val: weeks.filter(w=>w.status==='upcoming').length, icon:'🚀', color:'#3b82f6' },
        ].map(m => (
          <div key={m.label} style={{
            background:'white', borderRadius:16, padding:'18px 20px',
            border:'1px solid #e2e8f0', boxShadow:'0 2px 8px rgba(0,0,0,0.05)',
            position:'relative', overflow:'hidden',
          }}>
            <div style={{ position:'absolute', top:-16, right:-16, width:64, height:64, borderRadius:'50%', background:`${m.color}12` }} />
            <div style={{ fontSize:22, marginBottom:8 }}>{m.icon}</div>
            <div style={{ fontSize:'.68rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'.5px', color:'#94a3b8', marginBottom:4 }}>{m.label}</div>
            <div style={{ fontSize:'2rem', fontWeight:900, color:m.color }}>{m.val}</div>
          </div>
        ))}
      </div>

      {/* ── CREATE FORM ── */}
      {showForm && (
        <div style={{
          background:'white', borderRadius:18, border:'1.5px dashed rgba(99,102,241,0.35)',
          padding:'24px', marginBottom:24,
          boxShadow:'0 4px 16px rgba(99,102,241,0.08)',
        }}>
          <h3 style={{ fontWeight:800, fontSize:'1rem', color:'#0f172a', marginBottom:20, display:'flex', alignItems:'center', gap:8, paddingBottom:14, borderBottom:'1px solid #f1f5f9' }}>
            📅 Create New Reporting Week
          </h3>
          <form onSubmit={submit}>
            <div className="form-grid">
              <div className="form-field">
                <label>Week Number <span style={{color:'#ef4444'}}>*</span></label>
                <input className="field-input" type="number" min="1" max="52" value={form.weekNumber}
                  onChange={e => { setForm(f=>({...f,weekNumber:e.target.value})); autoFillTitle(e.target.value, form.year); }}
                  placeholder="e.g. 14" required />
              </div>
              <div className="form-field">
                <label>Year <span style={{color:'#ef4444'}}>*</span></label>
                <input className="field-input" type="number" min="2020" max="2030" value={form.year}
                  onChange={e => { setForm(f=>({...f,year:e.target.value})); autoFillTitle(form.weekNumber, e.target.value); }}
                  required />
              </div>
              <div className="form-field" style={{gridColumn:'1/-1'}}>
                <label>Title <span style={{color:'#ef4444'}}>*</span></label>
                <input className="field-input" value={form.title} onChange={e => setForm(f=>({...f,title:e.target.value}))} placeholder="Week 14 Report - 2026" required />
              </div>
              <div className="form-field">
                <label>Start Date <span style={{color:'#ef4444'}}>*</span></label>
                <input className="field-input" type="date" value={form.startDate} onChange={e => setForm(f=>({...f,startDate:e.target.value}))} required />
              </div>
              <div className="form-field">
                <label>End Date <span style={{color:'#ef4444'}}>*</span></label>
                <input className="field-input" type="date" value={form.endDate} onChange={e => setForm(f=>({...f,endDate:e.target.value}))} required />
              </div>
              <div className="form-field">
                <label>Academic Year</label>
                <input className="field-input" value={form.academicYear} onChange={e => setForm(f=>({...f,academicYear:e.target.value}))} placeholder="2025-26" />
              </div>
              <div className="form-field">
                <label>Semester</label>
                <select className="field-select" value={form.semester} onChange={e => setForm(f=>({...f,semester:e.target.value}))}>
                  <option value="">Select Semester</option>
                  <option>Odd Semester</option><option>Even Semester</option>
                </select>
              </div>
              <div className="form-field" style={{gridColumn:'1/-1'}}>
                <label>Description</label>
                <textarea className="field-textarea" value={form.description} onChange={e => setForm(f=>({...f,description:e.target.value}))} placeholder="Optional description..." style={{minHeight:70}} />
              </div>
            </div>
            <div className="form-actions" style={{marginTop:4}}>
              <button type="submit" className="btn btn-primary" disabled={saving} style={{gap:6}}>
                {saving ? '⏳ Creating…' : '✅ Create Week'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── WEEKS LIST ── */}
      {loading ? (
        <div className="loading-screen" style={{height:'40vh'}}><div className="loading-spinner"/></div>
      ) : weeks.length === 0 ? (
        <div style={{ background:'white', borderRadius:18, border:'1px solid #e2e8f0', padding:'60px 20px', textAlign:'center', color:'#64748b' }}>
          <div style={{ fontSize:48, marginBottom:16 }}>📅</div>
          <h3 style={{ fontWeight:700, marginBottom:8 }}>No weeks yet</h3>
          <p style={{ fontSize:'.88rem' }}>Create the first week to start collecting data</p>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          {weeks.map(w => {
            const completedCount = Object.values(w.sectionStatus||{}).filter(s=>s==='completed').length;
            const pct = Math.round((completedCount/17)*100);
            const stColor = STATUS_COLORS[w.status] || STATUS_COLORS.upcoming;
            return (
              <div key={w._id} style={{
                background:'white', borderRadius:18, border:'1px solid #e2e8f0',
                padding:'20px 24px', boxShadow:'0 2px 8px rgba(0,0,0,0.04)',
                transition:'all .2s', position:'relative', overflow:'hidden',
              }}>
                {/* Side accent bar */}
                <div style={{ position:'absolute', left:0, top:0, bottom:0, width:4,
                  background: w.status==='active' ? '#10b981' : w.status==='closed' ? '#ef4444' : '#3b82f6',
                  borderRadius:'18px 0 0 18px',
                }} />
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:14 }}>
                  {/* Info */}
                  <div>
                    <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:6 }}>
                      <h3 style={{ fontWeight:800, fontSize:'1rem', color:'#0f172a' }}>{w.title}</h3>
                      <span style={{ padding:'3px 10px', borderRadius:20, fontSize:'.68rem', fontWeight:700,
                        background: stColor.bg, color: stColor.color, border:`1px solid ${stColor.border}`,
                        display:'flex', alignItems:'center', gap:4
                      }}>
                        <span style={{ width:5, height:5, borderRadius:'50%', background: stColor.dot, display:'inline-block' }} />
                        {w.status?.toUpperCase()}
                      </span>
                    </div>
                    <div style={{ fontSize:'.8rem', color:'#64748b', display:'flex', flexWrap:'wrap', gap:12 }}>
                      <span>📅 {new Date(w.startDate).toLocaleDateString('en-IN',{day:'numeric',month:'short'})} – {new Date(w.endDate).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</span>
                      {w.academicYear && <span>🎓 AY: {w.academicYear}</span>}
                      {w.semester     && <span>📚 {w.semester}</span>}
                    </div>
                  </div>
                  {/* Actions */}
                  <div style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
                    <span style={{ fontSize:'.78rem', color:'#64748b', fontWeight:600 }}>{completedCount}/17 · {pct}%</span>
                    {w.status !== 'active' && (
                      <button className="btn btn-success btn-sm" onClick={() => updateStatus(w._id,'active')}>▶ Activate</button>
                    )}
                    {w.status === 'active' && (
                      <button className="btn btn-cancel btn-sm" onClick={() => updateStatus(w._id,'closed')}>⏹ Close</button>
                    )}
                    <button className="btn btn-danger btn-sm" onClick={() => deleteWeek(w._id)}>🗑️ Delete</button>
                  </div>
                </div>
                {/* Progress bar */}
                <div style={{ height:6, background:'#f1f5f9', borderRadius:8, marginTop:16, overflow:'hidden' }}>
                  <div style={{ height:'100%', width:`${pct}%`, background:'linear-gradient(90deg,#6366f1,#8b5cf6)', borderRadius:8, transition:'width .5s ease' }} />
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', marginTop:6, fontSize:'.7rem', color:'#94a3b8' }}>
                  <span>{completedCount} sections completed</span>
                  <span>{17 - completedCount} remaining</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
