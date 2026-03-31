import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, RadialBarChart, RadialBar } from 'recharts';
import api from '../services/api';
import { SECTIONS } from '../config/sections';
import { getSocket } from '../services/socket';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const STATUS_META = {
  completed:   { label: 'Completed',   color: '#10b981', bg: 'rgba(16,185,129,0.12)', icon: '✅' },
  in_progress: { label: 'In Progress', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)',  icon: '⚡' },
  pending:     { label: 'Pending',     color: '#94a3b8', bg: 'rgba(148,163,184,0.12)', icon: '⏳' },
};

const METRIC_CARDS = [
  { key: 'overallCompletion', label: 'Overall Completion', icon: '📊', unit: '%', gradient: 'linear-gradient(135deg,#4f46e5,#7c3aed,#6d28d9)', textColor: 'white', span: true },
  { key: 'totalEntries',      label: 'Total Entries',      icon: '📝', color: '#3b82f6' },
  { key: 'approvedEntries',   label: 'Approved',           icon: '✅', color: '#10b981' },
  { key: 'pendingEntries',    label: 'Pending Review',     icon: '⏳', color: '#f59e0b' },
  { key: 'totalFaculty',      label: 'Faculty Active',     icon: '👨‍🏫', color: '#8b5cf6' },
  { key: 'sectionsCompleted', label: 'Sections Done',      icon: '🏁', color: '#06b6d4', suffix: '/17' },
];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#1e293b', border: '1px solid #334155', padding: '10px 14px', borderRadius: 8, fontSize: '0.78rem' }}>
      <p style={{ color: '#94a3b8', marginBottom: 4 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: <strong style={{ color: 'white' }}>{p.value}</strong></p>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate  = useNavigate();
  const [weeks,       setWeeks]       = useState([]);
  const [activeWeek,  setActiveWeek]  = useState(null);
  const [analytics,   setAnalytics]   = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [filter,      setFilter]      = useState('all');

  const loadDashboard = useCallback(async () => {
    try {
      const wr = await api.get('/weeks');
      const wList = wr.data.weeks || [];
      setWeeks(wList);
      const w = wList.find(w => w.status === 'active') || wList[0];
      if (w) {
        setActiveWeek(w);
        const ar = await api.get(`/analytics/${w._id}`);
        setAnalytics(ar.data);
      }
    } catch { toast.error('Failed to load dashboard'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  useEffect(() => {
    if (!activeWeek) return;
    const s = getSocket();
    const refresh = () => api.get(`/analytics/${activeWeek._id}`).then(r => setAnalytics(r.data)).catch(() => {});
    s.on('entry:new',      refresh);
    s.on('entry:updated',  refresh);
    s.on('entry:deleted',  refresh);
    s.on('entry:reviewed', refresh);
    return () => { s.off('entry:new', refresh); s.off('entry:updated', refresh); s.off('entry:deleted', refresh); s.off('entry:reviewed', refresh); };
  }, [activeWeek]);

  const sectionStats = analytics?.sectionStats || [];
  const overview     = analytics?.overview || {};

  const filteredSections = sectionStats.filter(s => {
    if (filter === 'all')         return true;
    if (filter === 'completed')   return s.status === 'completed';
    if (filter === 'in_progress') return s.status === 'in_progress';
    if (filter === 'pending')     return s.status === 'pending';
    return true;
  });

  const barData = sectionStats.slice(0, 10).map(s => ({
    name: s.label?.split(' ')[0] || s.section,
    approved: s.approved || 0,
    pending:  s.pending  || 0,
    rejected: s.rejected || 0,
  }));

  const radialData = [
    { name: 'Completion', value: overview.overallCompletion || 0, fill: '#6366f1' },
  ];

  if (loading) return (
    <div className="loading-screen">
      <div className="loading-spinner" />
      <span>Loading dashboard…</span>
    </div>
  );

  return (
    <div className="page" style={{ maxWidth: 1400, margin: '0 auto', animation: 'fadeIn .6s ease-out' }}>
      {/* ── HEADER ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0f172a', marginBottom: 6, letterSpacing: '-0.5px' }}>
            Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'}, {user?.displayName?.split(' ')[0]} <span style={{ animation: 'wave 2.5s infinite', display: 'inline-block', transformOrigin: '70% 70%' }}>👋</span>
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
             <p style={{ color: '#64748b', fontSize: '0.92rem', fontWeight: 500 }}>
              {activeWeek ? `Week ${activeWeek.weekNumber} · ${activeWeek.title}` : 'No active week — create one to start'}
            </p>
            {activeWeek?.status === 'active' && (
              <span className="pill pill-green" style={{ fontSize: '0.65rem' }}>
                <span className="topbar-status-dot" style={{ width: 5, height: 5 }} /> LIVE NOW
              </span>
            )}
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: 12 }}>
          {weeks.length > 1 && (
            <div className="week-dropdown-wrap">
              <div className="week-dropdown" style={{ border: '1px solid #e2e8f0', padding: '10px 18px', borderRadius: 12, background: 'white', boxShadow: '0 2px 10px rgba(0,0,0,0.03)' }}>
                <span style={{ fontSize: '1rem' }}>🗓️</span>
                <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{activeWeek ? `${activeWeek.title}` : 'Select Week'}</span>
                <select value={activeWeek?._id || ''} onChange={e => {
                  const w = weeks.find(w => w._id === e.target.value);
                  if (w) { setActiveWeek(w); api.get(`/analytics/${w._id}`).then(r => setAnalytics(r.data)); }
                }}>
                  {weeks.map(w => <option key={w._id} value={w._id}>{w.title}</option>)}
                </select>
              </div>
            </div>
          )}
          <button className="btn btn-primary" onClick={() => navigate('/analytics')} style={{ padding: '10px 22px', borderRadius: 12 }}>
            View Full Report →
          </button>
        </div>
      </div>

      {/* ── METRIC GRID ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '2fr 1fr 1fr',
        gridAutoRows: 'minmax(120px, auto)',
        gap: 16,
        marginBottom: 28,
      }}>
        {/* Primary card */}
        <div style={{
          background: 'linear-gradient(145deg, #1e1b4b 0%, #312e81 40%, #1e1b4b 100%)',
          borderRadius: 24,
          padding: '32px',
          gridRow: 'span 2',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 20px 40px rgba(30, 27, 75, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          border: '1px solid rgba(255,255,255,0.08)',
        }}>
          {/* Enhanced decorative elements */}
          <div style={{ position:'absolute', top:-60, right:-60, width:220, height:220, borderRadius:'50%', background:'radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)' }} />
          <div style={{ position:'absolute', bottom:20, right:30, width:140, height:140, borderRadius:'50%', background:'radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)' }} />
          
          <div style={{ position:'relative', zIndex:1 }}>
            <div style={{ fontSize:'.75rem', fontWeight:800, textTransform:'uppercase', letterSpacing:'1.5px', color:'rgba(255,255,255,0.5)', marginBottom:8 }}>Institutional Progress</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <div style={{ fontSize:'4.2rem', fontWeight:900, color:'white', lineHeight:1 }}>
                {overview.overallCompletion || 0}
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'rgba(255,255,255,0.4)' }}>%</div>
            </div>
            <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.85rem', marginTop: 8, fontWeight: 500 }}>
              Performance baseline: <span style={{ color: '#4ade80', fontWeight: 700 }}>+4.2%</span> from last week
            </p>
          </div>

          <div style={{ position:'relative', zIndex:1 }}>
            <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16 }}>
              <div style={{ flex:1, height:10, background:'rgba(255,255,255,0.08)', borderRadius:6, overflow:'hidden', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ width:`${overview.overallCompletion||0}%`, height:'100%', background:'linear-gradient(90deg, #6366f1, #a855f7)', borderRadius:6, transition:'width 1s cubic-bezier(0.34, 1.56, 0.64, 1)' }} />
              </div>
              <span style={{ fontSize:'.82rem', fontWeight: 700, color:'white' }}>{overview.sectionsCompleted||0}/17</span>
            </div>

            <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
              {[
                { label:'Verified',  val: overview.approvedEntries||0, color:'#4ade80', icon: '✨' },
                { label:'In Review', val: overview.pendingEntries||0,  color:'#fbbf24', icon: '⏱️' },
                { label:'Faculty',   val: overview.totalFaculty||0,    color:'#a78bfa', icon: '👥' },
              ].map(m => (
                <div key={m.label} style={{ background:'rgba(255,255,255,0.04)', backdropFilter: 'blur(10px)', borderRadius:16, padding:'14px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ fontSize:'.7rem', color:'rgba(255,255,255,0.5)', marginBottom:4, fontWeight: 600 }}>{m.label}</div>
                  <div style={{ fontSize:'1.25rem', fontWeight:800, color:'white', display: 'flex', alignItems: 'center', gap: 5 }}>
                    {m.val}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Secondary cards */}
        {[
          { label:'Submissions',       val: overview.totalEntries||0,      icon:'📄', color:'#6366f1', trend: '+12% this week' },
          { label:'Milestones Met',    val: `${overview.sectionsCompleted||0}`, icon:'🎯', color:'#10b981', trend: 'On track' },
          { label:'Pending Review',    val: overview.pendingEntries||0, icon:'🔍', color:'#f59e0b', trend: 'Action required' },
          { label:'Institutional Rank',val: '#14', icon:'🏆', color:'#06b6d4', trend: 'Top 5%' },
        ].map(m => (
          <div key={m.label} className="metric-card" style={{
            background: 'white', borderRadius: 24, padding: '24px',
            border: '1px solid #f1f5f9', boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
            display: 'flex', flexDirection: 'column', justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ width: 44, height: 44, borderRadius: 14, background: `${m.color}12`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>
                {m.icon}
              </div>
              <span style={{ fontSize: '0.65rem', fontWeight: 700, color: m.color === '#10b981' ? '#10b981' : '#64748b', background: `${m.color}08`, padding: '4px 8px', borderRadius: 20 }}>
                {m.trend}
              </span>
            </div>
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize:'.75rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'.5px', color:'#94a3b8', marginBottom:4 }}>{m.label}</div>
              <div style={{ fontSize:'2rem', fontWeight:900, color: '#0f172a', letterSpacing: '-1px' }}>{m.val}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── CHARTS ROW ── */}
      <div style={{ display:'grid', gridTemplateColumns:'1.7fr 1fr', gap:24, marginBottom:32 }}>
        {/* Bar chart */}
        <div style={{ background:'white', borderRadius:24, padding:'28px', border:'1px solid #f1f5f9', boxShadow:'0 10px 40px rgba(0,0,0,0.02)' }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:28 }}>
            <div>
              <div style={{ fontWeight:800, fontSize:'1.05rem', color:'#0f172a', letterSpacing: '-0.3px' }}>Submissions Analysis</div>
              <div style={{ fontSize:'.82rem', color:'#64748b', marginTop:4, fontWeight: 500 }}>Distribution across reporting modules</div>
            </div>
            <div style={{ display:'flex', gap:16, fontSize:'.75rem', fontWeight: 700 }}>
              {[['#10b981','Approved'],['#f59e0b','Pending']].map(([c,l]) => (
                <span key={l} style={{ display:'flex', alignItems:'center', gap:6, color:'#475569' }}>
                  <span style={{ width:10, height:10, borderRadius:'50%', background:c, display:'inline-block' }} />{l}
                </span>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={barData} margin={{ left: -20, bottom: 0 }} barGap={8}>
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} dy={10} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc', radius: 8 }} />
              <Bar dataKey="approved" name="Approved" fill="#10b981" radius={[6,6,0,0]} barSize={24} />
              <Bar dataKey="pending"  name="Pending"  fill="#f59e0b" radius={[6,6,0,0]} barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Status Breakdown */}
        <div style={{ background:'white', borderRadius:24, padding:'28px', border:'1px solid #f1f5f9', boxShadow:'0 10px 40px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontWeight:800, fontSize:'1.05rem', color:'#0f172a', letterSpacing: '-0.3px' }}>Module Saturation</div>
            <div style={{ fontSize:'.82rem', color:'#64748b', marginTop:4, fontWeight: 500 }}>Live status of system components</div>
          </div>
          
          <div style={{ display:'flex', flexDirection:'column', gap:12, flex: 1 }}>
            {[
              { label:'Completed',   count: overview.sectionsCompleted  || 0, color:'#10b981', bg:'rgba(16,185,129,0.08)', icon: '✅' },
              { label:'In Progress', count: overview.sectionsInProgress  || 0, color:'#6366f1', bg:'rgba(99,102,241,0.08)', icon: '⚡' },
              { label:'Outstanding', count: (17 - (overview.sectionsCompleted || 0) - (overview.sectionsInProgress || 0)), color:'#94a3b8', bg:'rgba(148,163,184,0.08)', icon: '🔘' },
            ].map(({ label, count, color, bg, icon }) => (
              <div key={label} style={{ display:'flex', alignItems:'center', gap:14, padding:'16px 20px', background:bg, borderRadius:18, border: '1px solid rgba(0,0,0,0.02)', transition: 'all 0.2s ease' }}>
                <div style={{ fontSize: '1.2rem' }}>{icon}</div>
                <span style={{ flex:1, fontSize:'.88rem', fontWeight:700, color:'#1e293b' }}>{label}</span>
                <span style={{ fontSize:'1.3rem', fontWeight:900, color }}>{count}</span>
              </div>
            ))}
          </div>

          {/* Top contributor glass card */}
          {analytics?.facultyContributions?.[0] && (
            <div style={{ marginTop:24, padding:'18px', background:'linear-gradient(135deg, rgba(99,102,241,0.05) 0%, rgba(139,92,246,0.05) 100%)', borderRadius:20, border:'1px solid rgba(99,102,241,0.1)' }}>
              <div style={{ fontSize:'.7rem', fontWeight:800, color:'#6366f1', textTransform:'uppercase', letterSpacing:'1px', marginBottom:8 }}>⭐ MVP FACULTY</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#6366f1', display: 'flex', alignItems: 'center', justifyCenter: 'center', color: 'white', fontWeight: 800 }}>
                  {analytics.facultyContributions[0].name[0]}
                </div>
                <div>
                  <div style={{ fontSize:'.95rem', fontWeight:800, color:'#0f172a' }}>{analytics.facultyContributions[0].name}</div>
                  <div style={{ fontSize:'.78rem', color:'#64748b', fontWeight: 500 }}>{analytics.facultyContributions[0].count} contributions</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── SECTIONS GRID ── */}
      <div style={{ background:'white', borderRadius:28, border:'1px solid #f1f5f9', boxShadow:'0 10px 50px rgba(0,0,0,0.03)', overflow:'hidden', marginBottom: 40 }}>
        <div style={{ padding:'24px 32px', borderBottom:'1px solid #f8fafc', display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:20 }}>
          <div>
            <div style={{ fontWeight:800, fontSize:'1.1rem', color:'#0f172a', letterSpacing: '-0.3px' }}>Reporting Modules</div>
            <div style={{ fontSize:'.85rem', color:'#64748b', marginTop:4, fontWeight: 500 }}>Real-time synchronization across all departments</div>
          </div>
          <div className="filters-row" style={{ margin:0 }}>
            {[['all','All',17],['completed','✅ Done',overview.sectionsCompleted],['in_progress','⚡ Active',overview.sectionsInProgress],['pending','⏳ Pending',overview.sectionsPending]].map(([k,l,c]) => (
              <button key={k} className={`filter-btn ${filter===k?'active':''}`} onClick={() => setFilter(k)}>
                {l} <span className="count">{c??0}</span>
              </button>
            ))}
          </div>
        </div>

        <div style={{ padding:'24px 32px' }}>
          <div className="sections-advanced-grid" style={{ gap: '20px' }}>
            {filteredSections.map(sec => {
              const info = SECTIONS.find(s => s.key === sec.section) || {};
              const statusMeta = STATUS_META[sec.status] || STATUS_META.pending;
              const pct = sec.total > 0 ? Math.round((sec.approved/sec.total)*100) : 0;
              return (
                <div
                  key={sec.section}
                  className="section-item"
                  style={{ 
                    '--section-color': info.color || '#6366f1',
                    borderRadius: 22,
                    padding: '24px',
                    border: '1px solid #f1f5f9',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.02)',
                  }}
                  onClick={() => navigate(`/section/${sec.section}`)}
                >
                  <div className="section-item-header">
                    <div style={{ 
                      width: 44, height: 44,
                      borderRadius: 14,
                      background: `${info.color}10`,
                      display:'flex', alignItems:'center', justifyContent:'center',
                      fontSize: 20,
                    }}>{info.icon || '📋'}</div>
                    <span
                      className={`section-item-status ${sec.status}`}
                      style={{ background: statusMeta.bg, color: statusMeta.color, fontSize: '0.68rem', padding: '5px 12px', borderRadius: 12, fontWeight: 800 }}
                    >
                      {statusMeta.icon} {statusMeta.label}
                    </span>
                  </div>
                  
                  <h4 style={{ fontSize:'1rem', fontWeight:800, color:'#1e293b', marginTop: 16, marginBottom:4, flex: 1 }}>{sec.label || info.label}</h4>
                  <p style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: 20 }}>Current active reporting module</p>

                  <div style={{ marginBottom: 20 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8, fontSize:'.75rem', color:'#475569', fontWeight: 600 }}>
                      <span>{sec.approved||0} Verified</span>
                      <span style={{ color: info.color || '#6366f1', fontWeight: 800 }}>{pct}%</span>
                    </div>
                    <div style={{ height:7, background:'#f1f5f9', borderRadius:10, overflow:'hidden' }}>
                      <div style={{ height:'100%', width:`${pct}%`, background: `linear-gradient(90deg, ${info.color||'#6366f1'}, animate)`, borderRadius:10, transition:'width 1s ease' }} />
                    </div>
                  </div>
                  
                  <div className="section-item-meta" style={{ borderTop: '1px solid #f8fafc', paddingTop: 14 }}>
                    <span style={{ fontSize:'.78rem', color:'#94a3b8', fontWeight: 500 }}>{sec.pending||0} items in queue</span>
                    <span style={{ fontSize:'.82rem', fontWeight:800, color: info.color||'#6366f1', display:'flex', alignItems:'center', gap:4 }}>Access →</span>
                  </div>
                </div>
              );
            })}
          </div>
          {filteredSections.length === 0 && (
            <div className="empty-state" style={{ padding:'40px 20px' }}>
              <div className="empty-icon">🔍</div>
              <p>No sections match this filter</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
