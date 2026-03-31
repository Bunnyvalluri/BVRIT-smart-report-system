import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend,
} from 'recharts';
import api from '../services/api';
import { SECTIONS } from '../config/sections';
import toast from 'react-hot-toast';

const COLORS = ['#6366f1','#10b981','#f59e0b','#8b5cf6','#ec4899','#06b6d4','#f97316','#84cc16','#ef4444','#3b82f6'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{background:'#1e293b',border:'1px solid #334155',padding:'10px 14px',borderRadius:8,fontSize:'.78rem'}}>
      <p style={{color:'#94a3b8',marginBottom:4}}>{label}</p>
      {payload.map((p,i) => <p key={i} style={{color:p.color}}>{p.name}: <strong style={{color:'white'}}>{p.value}</strong></p>)}
    </div>
  );
};

export default function AnalyticsPage() {
  const [weeks,      setWeeks]      = useState([]);
  const [activeWeek, setActiveWeek] = useState(null);
  const [data,       setData]       = useState(null);
  const [loading,    setLoading]    = useState(true);

  useEffect(() => { loadWeeks(); }, []);

  const loadWeeks = async () => {
    try {
      const res = await api.get('/weeks');
      setWeeks(res.data.weeks || []);
      const w = res.data.weeks.find(w => w.status === 'active') || res.data.weeks[0];
      if (w) { setActiveWeek(w); loadAnalytics(w._id); }
    } finally { setLoading(false); }
  };

  const loadAnalytics = async (weekId) => {
    setLoading(true);
    try {
      const res = await api.get(`/analytics/${weekId}`);
      setData(res.data);
    } catch { toast.error('Failed to load analytics'); }
    finally { setLoading(false); }
  };

  const o = data?.overview || {};
  const statusPieData = [
    { name:'Completed',   value: o.sectionsCompleted  || 0, color:'#10b981' },
    { name:'In Progress', value: o.sectionsInProgress || 0, color:'#f59e0b' },
    { name:'Pending',     value: o.sectionsPending    || 17, color:'#e2e8f0'  },
  ];

  if (loading) return <div className="loading-screen"><div className="loading-spinner"/></div>;

  return (
    <div className="page">
      {/* ── HEADER ── */}
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontSize:'1.7rem', fontWeight:900, color:'#0f172a', marginBottom:4 }}>📈 Analytics</h1>
        <p style={{ color:'#64748b', fontSize:'.88rem' }}>Section-wise completion, faculty contributions, and activity insights</p>
      </div>

      {/* Week selector */}
      <div className="week-selector" style={{ marginBottom:24 }}>
        {weeks.map(w => (
          <button key={w._id} className={`week-pill ${activeWeek?._id===w._id?'active':''}`}
            onClick={() => { setActiveWeek(w); loadAnalytics(w._id); }}>
            W{w.weekNumber} {w.year}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW STAT CARDS ── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(210px,1fr))', gap:20, marginBottom:32 }}>
        {[
          { label:'Overall Completion', val:`${o.overallCompletion||0}%`, icon:'📊', color:'#6366f1', gradient:'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)' },
          { label:'Total Entries',      val: o.totalEntries||0,           icon:'📄', color:'#6366f1' },
          { label:'Approved Entries',   val: o.approvedEntries||0,        icon:'✨', color:'#10b981' },
          { label:'Pending Review',     val: o.pendingEntries||0,         icon:'🔍', color:'#f59e0b' },
          { label:'Faculty Active',     val: o.totalFaculty||0,           icon:'👥', color:'#8b5cf6' },
          { label:'Sections Done',      val:`${o.sectionsCompleted||0}/17`,icon:'⛳', color:'#06b6d4' },
        ].map(m => (
          <div key={m.label} style={{
            background: m.gradient ? m.gradient : 'white',
            borderRadius:24, padding:'24px',
            border: m.gradient ? 'none' : '1px solid #f1f5f9',
            boxShadow: m.gradient ? '0 12px 30px rgba(79,70,229,0.25)' : '0 4px 20px rgba(0,0,0,0.02)',
            position:'relative', overflow:'hidden',
            color: m.gradient ? 'white' : '#0f172a',
            transition: 'var(--t)',
          }} className="stat-hover-card">
            {!m.gradient && <div style={{ position:'absolute', top:-20, right:-20, width:80, height:80, borderRadius:'50%', background:`${m.color}08` }} />}
            <div style={{ fontSize:28, marginBottom:16 }}>{m.icon}</div>
            <div style={{ fontSize:'.72rem', fontWeight:800, textTransform:'uppercase', letterSpacing:'1px', color: m.gradient ? 'rgba(255,255,255,0.6)' : '#94a3b8', marginBottom:6 }}>{m.label}</div>
            <div style={{ fontSize:'2.2rem', fontWeight:900, color: m.gradient ? 'white' : '#1e293b', letterSpacing: '-1px' }}>{m.val}</div>
          </div>
        ))}
      </div>

      {/* ── CHARTS ROW ── */}
      {data && (
        <>
          <div className="analytics-grid">
            {/* Bar chart */}
            <div style={{ background:'white', borderRadius:24, padding:'28px', border:'1px solid #f1f5f9', boxShadow:'0 10px 40px rgba(0,0,0,0.02)' }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:28 }}>
                <div>
                  <div style={{ fontWeight:800, fontSize:'1.05rem', color:'#0f172a', letterSpacing: '-0.3px' }}>📋 Module distribution</div>
                  <div style={{ fontSize:'.82rem', color:'#64748b', marginTop:4, fontWeight: 500 }}>Approved vs Pending vs Rejected</div>
                </div>
                <div style={{ display:'flex', gap:16, fontSize:'.75rem', fontWeight: 700 }}>
                  {[['#10b981','Approved'],['#f59e0b','Pending'],['#ef4444','Rejected']].map(([c,l]) => (
                    <span key={l} style={{ display:'flex', alignItems:'center', gap:6, color:'#475569' }}>
                      <span style={{ width:10, height:10, borderRadius:'50%', background:c, display:'inline-block' }} />{l}
                    </span>
                  ))}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={data.sectionStats} margin={{ left:-20, bottom:60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f8fafc" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize:10, fill:'#64748b', fontWeight: 600 }} angle={-45} textAnchor="end" interval={0} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize:10, fill:'#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill:'#f8fafc', radius:8 }} />
                  <Bar dataKey="approved" name="Approved" fill="#10b981" radius={[5,5,0,0]} barSize={16} />
                  <Bar dataKey="pending"  name="Pending"  fill="#f59e0b" radius={[5,5,0,0]} barSize={16} />
                  <Bar dataKey="rejected" name="Rejected" fill="#ef4444" radius={[5,5,0,0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Pie + leaderboard */}
            <div style={{ background:'white', borderRadius:24, padding:'28px', border:'1px solid #f1f5f9', boxShadow:'0 10px 40px rgba(0,0,0,0.02)' }}>
              <div style={{ fontWeight:800, fontSize:'1.05rem', color:'#0f172a', letterSpacing: '-0.3px', marginBottom:4 }}>🟡 Status Saturation</div>
              <div style={{ fontSize:'.82rem', color:'#64748b', marginBottom:20, fontWeight: 500 }}>System completion health</div>

              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value" paddingAngle={3}>
                    {statusPieData.map((e,i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip formatter={(v,n)=>[v,n]} contentStyle={{ background:'#1e293b', border:'1px solid #334155', borderRadius:8, fontSize:'.78rem', color:'white' }} />
                </PieChart>
              </ResponsiveContainer>

              <div style={{ display:'flex', justifyContent:'center', gap:14, marginBottom:16, flexWrap:'wrap' }}>
                {statusPieData.map(d => (
                  <div key={d.name} style={{ display:'flex', alignItems:'center', gap:5, fontSize:'.73rem', color:'#64748b' }}>
                    <div style={{ width:8, height:8, borderRadius:'50%', background:d.color }} />
                    {d.name}: <strong style={{ color:'#0f172a', marginLeft:3 }}>{d.value}</strong>
                  </div>
                ))}
              </div>

              {/* Top contributors */}
              <div style={{ borderTop:'1px solid #f1f5f9', paddingTop:16 }}>
                <div style={{ fontSize:'.75rem', fontWeight:800, color:'#0f172a', marginBottom:10, textTransform:'uppercase', letterSpacing:'.4px' }}>🏆 Top Contributors</div>
                {data.facultyContributions?.slice(0,5).map((f,i) => (
                  <div key={f.uid} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 0', borderBottom:'1px solid #f8fafc' }}>
                    <div style={{
                      width:24, height:24, borderRadius:'50%',
                      background: COLORS[i % COLORS.length],
                      display:'flex', alignItems:'center', justifyContent:'center',
                      fontSize:'.7rem', fontWeight:800, color:'white', flexShrink:0,
                    }}>{i+1}</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:'.82rem', fontWeight:700, color:'#0f172a' }}>{f.name}</div>
                      <div style={{ fontSize:'.7rem', color:'#94a3b8' }}>{f.sectionCount} sections · {f.approved} approved</div>
                    </div>
                    <span style={{ fontSize:'.9rem', fontWeight:900, color: COLORS[i%COLORS.length] }}>{f.count}</span>
                  </div>
                ))}
                {!data.facultyContributions?.length && <div style={{ fontSize:'.82rem', color:'#94a3b8', textAlign:'center' }}>No data yet</div>}
              </div>
            </div>
          </div>

          {/* ── DAILY ACTIVITY ── */}
          {data.dailyActivity?.length > 0 && (
            <div style={{ background:'white', borderRadius:18, padding:'20px', marginBottom:20, border:'1px solid #e2e8f0', boxShadow:'0 2px 8px rgba(0,0,0,0.05)' }}>
              <div style={{ fontWeight:700, fontSize:'.9rem', color:'#0f172a', marginBottom:4 }}>📆 Daily Activity (Last 7 Days)</div>
              <div style={{ fontSize:'.75rem', color:'#94a3b8', marginBottom:16 }}>Entry submissions per day</div>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={data.dailyActivity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="label" tick={{ fontSize:10, fill:'#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize:10, fill:'#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ stroke:'rgba(99,102,241,0.2)', strokeWidth:2 }} />
                  <Line type="monotone" dataKey="count" name="Entries" stroke="#6366f1" strokeWidth={2.5}
                    dot={{ fill:'#6366f1', r:4, strokeWidth:2, stroke:'white' }}
                    activeDot={{ r:6, fill:'#6366f1', stroke:'white', strokeWidth:2 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* ── SECTION STATUS TABLE ── */}
          <div style={{ background:'white', borderRadius:24, overflow:'hidden', border:'1px solid #f1f5f9', boxShadow:'0 10px 40px rgba(0,0,0,0.02)' }}>
            <div style={{ padding:'24px 28px', background:'#f8fafc', borderBottom:'1px solid #f1f5f9', fontWeight:800, fontSize:'1rem', color:'#0f172a', letterSpacing: '-0.3px' }}>
              📊 Synchronized Dataset Overview
            </div>
            <div style={{ overflowX:'auto' }}>
              <table style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead>
                  <tr>
                    {['Section','Status','Total','Approved','Rejected','Completion'].map(h => (
                      <th key={h} style={{ padding:'10px 16px', textAlign:'left', fontSize:'.68rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'.5px', color:'#94a3b8', background:'#f8fafc', borderBottom:'1px solid #f1f5f9', whiteSpace:'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.sectionStats.map((s,idx) => {
                    const sec = SECTIONS.find(ss => ss.key === s.section);
                    const statusColors = { completed:{bg:'rgba(16,185,129,0.10)',c:'#065f46'}, in_progress:{bg:'rgba(245,158,11,0.10)',c:'#92400e'}, pending:{bg:'rgba(148,163,184,0.10)',c:'#64748b'} };
                    const sc = statusColors[s.status] || statusColors.pending;
                    return (
                      <tr key={s.section} style={{ background: idx%2===0?'white':'#fafbfc' }}>
                        <td style={{ padding:'12px 16px', display:'flex', alignItems:'center', gap:8 }}>
                          <span style={{ fontSize:16 }}>{sec?.icon||'📋'}</span>
                          <span style={{ fontSize:'.83rem', fontWeight:600, color:'#0f172a' }}>{s.label}</span>
                        </td>
                        <td style={{ padding:'12px 16px' }}>
                          <span style={{ padding:'3px 10px', borderRadius:20, fontSize:'.7rem', fontWeight:700, background:sc.bg, color:sc.c }}>
                            {(s.status||'pending').replace('_',' ')}
                          </span>
                        </td>
                        <td style={{ padding:'12px 16px', fontSize:'.83rem', color:'#0f172a', fontWeight:600 }}>{s.total}</td>
                        <td style={{ padding:'12px 16px', fontSize:'.83rem', color:'#10b981', fontWeight:700 }}>{s.approved}</td>
                        <td style={{ padding:'12px 16px', fontSize:'.83rem', color:'#ef4444', fontWeight:700 }}>{s.rejected}</td>
                        <td style={{ padding:'12px 16px' }}>
                          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                            <div style={{ flex:1, height:6, background:'#f1f5f9', borderRadius:4, overflow:'hidden', minWidth:80 }}>
                              <div style={{ height:'100%', width:`${s.completionPct||0}%`, background: sec?.color||'#6366f1', borderRadius:4 }} />
                            </div>
                            <span style={{ fontSize:'.75rem', fontWeight:700, color: sec?.color||'#6366f1', minWidth:32 }}>{s.completionPct||0}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {!data && !loading && (
        <div style={{ textAlign:'center', padding:'60px', color:'#94a3b8' }}>
          <div style={{ fontSize:44, marginBottom:16 }}>📊</div>
          <h3 style={{ fontWeight:700, marginBottom:8, color:'#64748b' }}>No analytics yet</h3>
          <p>Select a week with data to view analytics</p>
        </div>
      )}
    </div>
  );
}
