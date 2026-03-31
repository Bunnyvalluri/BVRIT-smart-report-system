import { useEffect, useState } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

const ROLE_CONFIG = {
  admin:       { color:'#8b5cf6', bg:'rgba(139,92,246,0.10)', border:'rgba(139,92,246,0.25)' },
  coordinator: { color:'#3b82f6', bg:'rgba(59,130,246,0.10)', border:'rgba(59,130,246,0.25)' },
  faculty:     { color:'#10b981', bg:'rgba(16,185,129,0.10)', border:'rgba(16,185,129,0.25)' },
};

export default function UserManagement() {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data.users || []);
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  };

  const changeRole = async (uid, role) => {
    try {
      await api.put(`/users/${uid}/role`, { role });
      toast.success('Role updated!');
      loadUsers();
    } catch { toast.error('Failed to update role'); }
  };

  const toggleUser = async (uid) => {
    try {
      await api.put(`/users/${uid}/toggle`);
      toast.success('User status toggled');
      loadUsers();
    } catch { toast.error('Failed to toggle user'); }
  };

  const filtered = users.filter(u => {
    const matchSearch = !search || (
      u.displayName?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.department?.toLowerCase().includes(search.toLowerCase())
    );
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const counts = {
    admin:       users.filter(u=>u.role==='admin').length,
    coordinator: users.filter(u=>u.role==='coordinator').length,
    faculty:     users.filter(u=>u.role==='faculty').length,
  };

  return (
    <div className="page">
      {/* ── HEADER ── */}
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontSize:'1.7rem', fontWeight:900, color:'#0f172a', marginBottom:4 }}>👥 User Management</h1>
        <p style={{ color:'#64748b', fontSize:'.88rem' }}>Manage roles and access control for all registered users</p>
      </div>

      {/* ── STAT CARDS ── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))', gap:16, marginBottom:28 }}>
        {[
          { label:'Total Users',  val: users.length,   icon:'👥', color:'#6366f1' },
          { label:'Admins',       val: counts.admin,   icon:'👑', color:'#8b5cf6' },
          { label:'Coordinators', val: counts.coordinator, icon:'🔍', color:'#3b82f6' },
          { label:'Faculty',      val: counts.faculty, icon:'👨‍🏫', color:'#10b981' },
          { label:'Active',       val: users.filter(u=>u.isActive!==false).length, icon:'🟢', color:'#22c55e' },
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

      {/* ── SEARCH & FILTER ── */}
      <div style={{ display:'flex', gap:12, marginBottom:20, flexWrap:'wrap', alignItems:'center' }}>
        <div style={{ position:'relative', flex:1, minWidth:240 }}>
          <span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', fontSize:15 }}>🔍</span>
          <input
            style={{
              width:'100%', padding:'9px 14px 9px 36px',
              border:'1.5px solid #e2e8f0', borderRadius:10,
              fontSize:'.87rem', background:'white',
              boxShadow:'0 2px 8px rgba(0,0,0,0.04)',
              outline:'none', transition:'all .2s',
            }}
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, email, department…"
            onFocus={e => { e.target.style.borderColor='#6366f1'; e.target.style.boxShadow='0 0 0 3px rgba(99,102,241,0.12)'; }}
            onBlur ={e => { e.target.style.borderColor='#e2e8f0'; e.target.style.boxShadow='0 2px 8px rgba(0,0,0,0.04)'; }}
          />
        </div>
        <div style={{ display:'flex', gap:6 }}>
          {[['all','All','#6366f1'],['admin','Admins','#8b5cf6'],['coordinator','Coordinators','#3b82f6'],['faculty','Faculty','#10b981']].map(([val,lbl,c]) => (
            <button key={val} onClick={() => setRoleFilter(val)} style={{
              padding:'7px 14px', borderRadius:20, fontSize:'.78rem', fontWeight:700, cursor:'pointer', transition:'all .2s',
              background: roleFilter===val ? c : 'white',
              color:       roleFilter===val ? 'white' : '#64748b',
              border:      `1.5px solid ${roleFilter===val ? c : '#e2e8f0'}`,
              boxShadow:   roleFilter===val ? `0 3px 10px ${c}40` : '0 1px 3px rgba(0,0,0,0.05)',
            }}>{lbl}</button>
          ))}
        </div>
      </div>

      {/* ── TABLE ── */}
      {loading ? (
        <div className="loading-screen" style={{height:'40vh'}}><div className="loading-spinner"/></div>
      ) : (
        <div style={{ background:'white', borderRadius:18, border:'1px solid #e2e8f0', overflow:'hidden', boxShadow:'0 2px 8px rgba(0,0,0,0.04)' }}>
          {/* Table header */}
          <div style={{ display:'grid', gridTemplateColumns:'2fr 2fr 1.2fr 1.2fr 1fr 1fr 1.2fr', gap:0, background:'#f8fafc', borderBottom:'1px solid #f1f5f9', padding:'10px 20px' }}>
            {['User','Email','Department','Role','Joined','Status','Actions'].map(h => (
              <div key={h} style={{ fontSize:'.68rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'.5px', color:'#94a3b8' }}>{h}</div>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div style={{ textAlign:'center', padding:'50px', color:'#94a3b8' }}>
              <div style={{ fontSize:40, marginBottom:12 }}>👥</div>
              <div style={{ fontWeight:600 }}>No users found</div>
            </div>
          ) : (
            filtered.map((u, idx) => {
              const rc = ROLE_CONFIG[u.role] || ROLE_CONFIG.faculty;
              const isActive = u.isActive !== false;
              const initial = u.displayName?.charAt(0).toUpperCase() || '?';
              const avatarColors = ['#6366f1','#8b5cf6','#3b82f6','#10b981','#f59e0b','#ec4899','#06b6d4'];
              const avatarBg = avatarColors[idx % avatarColors.length];
              return (
                <div key={u._id} style={{
                  display:'grid', gridTemplateColumns:'2fr 2fr 1.2fr 1.2fr 1fr 1fr 1.2fr',
                  gap:0, padding:'14px 20px',
                  borderBottom:'1px solid #f8fafc',
                  alignItems:'center',
                  transition:'background .15s',
                  background: idx%2===0 ? 'white' : '#fafbfc',
                }}
                  onMouseEnter={e=>e.currentTarget.style.background='rgba(99,102,241,0.03)'}
                  onMouseLeave={e=>e.currentTarget.style.background=idx%2===0?'white':'#fafbfc'}
                >
                  {/* User */}
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <div style={{
                      width:34, height:34, borderRadius:'50%',
                      background:`linear-gradient(135deg,${avatarBg},${avatarBg}cc)`,
                      display:'flex', alignItems:'center', justifyContent:'center',
                      fontWeight:800, fontSize:'.82rem', color:'white', flexShrink:0,
                      boxShadow:`0 2px 6px ${avatarBg}50`,
                    }}>{initial}</div>
                    <span style={{ fontWeight:600, fontSize:'.85rem', color:'#0f172a' }}>{u.displayName}</span>
                  </div>
                  {/* Email */}
                  <span style={{ fontSize:'.8rem', color:'#64748b' }}>{u.email}</span>
                  {/* Department */}
                  <span style={{ fontSize:'.8rem', color:'#94a3b8' }}>{u.department || '—'}</span>
                  {/* Role */}
                  <div>
                    <select
                      value={u.role}
                      onChange={e => changeRole(u.uid || u._id, e.target.value)}
                      style={{
                        background: rc.bg, color: rc.color,
                        border: `1.5px solid ${rc.border}`,
                        fontSize:'.78rem', padding:'4px 8px',
                        borderRadius:8, fontWeight:700, cursor:'pointer', outline:'none',
                      }}
                    >
                      <option value="faculty">Faculty</option>
                      <option value="coordinator">Coordinator</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  {/* Joined */}
                  <span style={{ fontSize:'.76rem', color:'#94a3b8' }}>
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : '—'}
                  </span>
                  {/* Status */}
                  <span style={{
                    padding:'3px 10px', borderRadius:20, fontSize:'.7rem', fontWeight:700, display:'inline-flex', alignItems:'center', gap:4,
                    background: isActive ? 'rgba(16,185,129,0.10)' : 'rgba(239,68,68,0.10)',
                    color:      isActive ? '#065f46' : '#991b1b',
                  }}>
                    <span style={{ width:5, height:5, borderRadius:'50%', background: isActive?'#10b981':'#ef4444', display:'inline-block' }} />
                    {isActive ? 'Active' : 'Inactive'}
                  </span>
                  {/* Actions */}
                  <div>
                    <button
                      onClick={() => toggleUser(u.uid || u._id)}
                      style={{
                        padding:'5px 12px', borderRadius:8, fontSize:'.75rem', fontWeight:700, cursor:'pointer', border:'none', transition:'all .2s',
                        background: isActive ? 'rgba(239,68,68,0.10)' : 'rgba(16,185,129,0.10)',
                        color:      isActive ? '#991b1b' : '#065f46',
                      }}
                    >
                      {isActive ? '🚫 Deactivate' : '✅ Activate'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
