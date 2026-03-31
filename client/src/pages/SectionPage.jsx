import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { SECTION_MAP } from '../config/sections';
import { getSocket, emitTyping, emitStopTyping, joinWeekRoom, leaveWeekRoom } from '../services/socket';
import api from '../services/api';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';

export default function SectionPage() {
  const { sectionKey } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const section = SECTION_MAP[sectionKey];

  const [weeks, setWeeks] = useState([]);
  const [activeWeek, setActiveWeek] = useState(null);
  const [entries, setEntries] = useState([]);
  const [form, setForm] = useState({});
  const [editEntry, setEditEntry] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [typingUser, setTypingUser] = useState(null);
  const [autofillData, setAutofillData] = useState({});
  const [autofillOpen, setAutofillOpen] = useState({});
  const [reviewModal, setReviewModal] = useState(null);
  const [historyModal, setHistoryModal] = useState(null);
  const typingTimeout = useRef(null);

  useEffect(() => {
    if (!section) { navigate('/dashboard'); return; }
    loadWeeks();
  }, [sectionKey]);

  useEffect(() => {
    if (activeWeek?._id && sectionKey && Object.keys(form).length > 0) {
      const draftKey = `draft_${activeWeek._id}_${sectionKey}`;
      localStorage.setItem(draftKey, JSON.stringify(form));
    }
  }, [form, activeWeek?._id, sectionKey]);

  useEffect(() => {
    if (!activeWeek) return;
    loadEntries();
    joinWeekRoom(activeWeek._id);

    const socket = getSocket();
    socket.on('entry:new', (e) => { if (e.sectionType === sectionKey) setEntries(prev => [e, ...prev]); });
    socket.on('entry:updated', ({ entry }) => { if (entry.sectionType === sectionKey) setEntries(prev => prev.map(e => e._id === entry._id ? entry : e)); });
    socket.on('entry:deleted', ({ entryId }) => setEntries(prev => prev.filter(e => e._id !== entryId)));
    socket.on('entry:reviewed', ({ entry }) => { if (entry.sectionType === sectionKey) setEntries(prev => prev.map(e => e._id === entry._id ? entry : e)); });
    socket.on('section:typing', ({ section: s, name }) => { if (s === sectionKey && name !== user.displayName) setTypingUser(name); });
    socket.on('section:stopTyping', ({ section: s }) => { if (s === sectionKey) setTypingUser(null); });

    return () => {
      leaveWeekRoom(activeWeek._id);
      socket.off('entry:new'); socket.off('entry:updated'); socket.off('entry:deleted');
      socket.off('entry:reviewed'); socket.off('section:typing'); socket.off('section:stopTyping');
    };
  }, [activeWeek?._id, sectionKey]);

  const loadWeeks = async () => {
    setLoading(true);
    try {
      const res = await api.get('/weeks');
      setWeeks(res.data.weeks);
      const active = res.data.weeks.find(w => w.status === 'active') || res.data.weeks[0];
      if (active) {
        setActiveWeek(active);
        // Load draft
        const draftKey = `draft_${active._id}_${sectionKey}`;
        const draft = localStorage.getItem(draftKey);
        if (draft) {
          try { setForm(JSON.parse(draft)); } catch(e){}
        }
      }
    } finally { setLoading(false); }
  };

  const loadEntries = async () => {
    if (!activeWeek) return;
    setLoading(true);
    try {
      const res = await api.get(`/entries/${activeWeek._id}/${sectionKey}`);
      setEntries(res.data.entries);
    } finally { setLoading(false); }
  };

  const handleFormChange = (fieldName, value) => {
    setForm(f => ({ ...f, [fieldName]: value }));

    // Emit typing
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    emitTyping(activeWeek?._id, sectionKey, user.uid, user.displayName);
    typingTimeout.current = setTimeout(() => emitStopTyping(activeWeek?._id, sectionKey), 2000);

    // Autofill for marked fields
    const field = section.fields.find(f => f.name === fieldName);
    if (field?.autofill && value.length >= 2) fetchAutofill(fieldName, value);
  };

  const fetchAutofill = async (fieldName, q) => {
    try {
      const res = await api.get(`/entries/suggestions/${fieldName}`, { params: { q } });
      setAutofillData(prev => ({ ...prev, [fieldName]: res.data.suggestions }));
      setAutofillOpen(prev => ({ ...prev, [fieldName]: true }));
    } catch {}
  };

  const selectAutofill = (fieldName, value) => {
    setForm(f => ({ ...f, [fieldName]: value }));
    setAutofillOpen(prev => ({ ...prev, [fieldName]: false }));
  };

  const submitEntry = async (e) => {
    e.preventDefault();
    // Validate required fields
    for (const f of section.fields) {
      if (f.required && !form[f.name]) {
        toast.error(`${f.label} is required`);
        return;
      }
    }
    setSaving(true);
    try {
      if (editEntry) {
        await api.put(`/entries/${editEntry._id}`, { data: form });
        toast.success('Entry updated!');
        setEditEntry(null);
      } else {
        await api.post('/entries', { weekId: activeWeek._id, sectionType: sectionKey, data: form });
        toast.success('Entry added!');
      }
      setForm({});
      localStorage.removeItem(`draft_${activeWeek._id}_${sectionKey}`);
      loadEntries();
      emitStopTyping(activeWeek?._id, sectionKey);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save entry');
    } finally { setSaving(false); }
  };

  const deleteEntry = async (id) => {
    if (!window.confirm('Delete this entry?')) return;
    try {
      await api.delete(`/entries/${id}`);
      toast.success('Entry deleted');
      loadEntries();
    } catch { toast.error('Delete failed'); }
  };

  const startEdit = (entry) => {
    setEditEntry(entry);
    setForm(entry.data);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const review = async (entryId, status, reviewNote) => {
    try {
      await api.put(`/entries/${entryId}/review`, { status, reviewNote });
      toast.success(`Entry ${status}!`);
      setReviewModal(null);
      loadEntries();
    } catch { toast.error('Review failed'); }
  };

  const rollback = async (entryId, versionIndex) => {
    try {
      await api.put(`/entries/${entryId}/rollback/${versionIndex}`);
      toast.success('Rolled back to previous version');
      setHistoryModal(null);
      loadEntries();
    } catch { toast.error('Rollback failed'); }
  };

  if (!section) return null;

  const approvedCount  = entries.filter(e => e.status === 'approved').length;
  const pendingCount   = entries.filter(e => e.status === 'submitted').length;
  const rejectedCount  = entries.filter(e => e.status === 'rejected').length;

  return (
    <div className="page">
      {/* ── SECTION HEADER ── */}
      <div style={{
        background: `linear-gradient(135deg, ${section.color}18 0%, ${section.color}08 100%)`,
        border: `1.5px solid ${section.color}30`,
        borderRadius: 18,
        padding: '22px 26px',
        marginBottom: 20,
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        gap: 18,
      }}>
        {/* Left color bar */}
        <div style={{ position:'absolute', left:0, top:0, bottom:0, width:5, background: section.color, borderRadius:'18px 0 0 18px' }} />
        {/* Icon */}
        <div style={{
          width: 56, height: 56, borderRadius: 14, flexShrink: 0,
          background: `${section.color}22`,
          border: `2px solid ${section.color}35`,
          display:'flex', alignItems:'center', justifyContent:'center',
          fontSize: 26,
        }}>{section.icon}</div>
        {/* Info */}
        <div style={{ flex:1, minWidth:0 }}>
          <h1 style={{ fontSize:'1.4rem', fontWeight:900, color:'#0f172a', marginBottom:3 }}>{section.label}</h1>
          <div style={{ display:'flex', flexWrap:'wrap', gap:12, fontSize:'.78rem', color:'#64748b' }}>
            <span>📝 {section.fields.length} fields</span>
            <span>📋 {entries.length} total entries</span>
            {activeWeek && <span>🗓️ {activeWeek.title}</span>}
          </div>
        </div>
        {/* Stats pills */}
        <div style={{ display:'flex', gap:8, flexShrink:0, flexWrap:'wrap' }}>
          <span style={{ padding:'5px 12px', borderRadius:20, background:'rgba(16,185,129,0.12)', color:'#065f46', fontSize:'.75rem', fontWeight:700 }}>✅ {approvedCount} approved</span>
          <span style={{ padding:'5px 12px', borderRadius:20, background:'rgba(245,158,11,0.12)', color:'#92400e', fontSize:'.75rem', fontWeight:700 }}>⏳ {pendingCount} pending</span>
          <span style={{ padding:'5px 12px', borderRadius:20, background:'rgba(239,68,68,0.10)', color:'#991b1b', fontSize:'.75rem', fontWeight:700 }}>❌ {rejectedCount} rejected</span>
        </div>
        <button className="btn btn-outline btn-sm" onClick={() => navigate('/dashboard')} style={{ flexShrink:0, gap:4 }}>← Back</button>
      </div>

      {/* Week selector */}
      <div className="week-selector">
        {weeks.map(w => (
          <button
            key={w._id}
            className={`week-pill ${activeWeek?._id === w._id ? 'active' : ''} ${w.status==='closed'?'closed':''}`}
            onClick={() => setActiveWeek(w)}
          >
            W{w.weekNumber} {w.year}
          </button>
        ))}
      </div>

      {/* Typing Indicator */}
      {typingUser && (
        <div className="typing-indicator" style={{marginBottom:16}}>
          <div className="typing-dots"><span/><span/><span/></div>
          <span><strong>{typingUser}</strong> is editing this section...</span>
        </div>
      )}

      {/* Form */}
      {activeWeek && (activeWeek.status !== 'closed' || user.role !== 'faculty') && (
        <div className="form-panel">
          <h3>
            {editEntry ? '✏️ Edit Entry' : '➕ Add New Entry'}
            {Object.keys(form).length > 0 && !editEntry && (
              <span style={{fontSize:'0.75rem', color:'var(--text-muted)', fontWeight:400, marginLeft:12}}>
                Draft saved locally
              </span>
            )}
            {editEntry && (
              <button className="btn btn-cancel btn-sm" style={{marginLeft:'auto'}}
                onClick={() => { setEditEntry(null); setForm({}); }}>
                ✕ Cancel Edit
              </button>
            )}
          </h3>
          <form onSubmit={submitEntry}>
            <div className="form-grid">
              {section.fields.map(f => (
                <div key={f.name} className="form-field" style={f.type==='textarea'?{gridColumn:'1/-1'}:{}}>
                  <label>{f.label}{f.required && <span style={{color:'var(--red)'}}> *</span>}</label>
                  {f.autofill ? (
                    <div className="autofill-wrap">
                      <input
                        className="field-input"
                        value={form[f.name] || ''}
                        onChange={e => handleFormChange(f.name, e.target.value)}
                        onBlur={() => setTimeout(() => setAutofillOpen(p => ({...p,[f.name]:false})), 200)}
                        placeholder={`Enter ${f.label.toLowerCase()}...`}
                      />
                      {autofillOpen[f.name] && autofillData[f.name]?.length > 0 && (
                        <div className="autofill-dropdown">
                          {autofillData[f.name].map(s => (
                            <div key={s} className="autofill-item" onMouseDown={() => selectAutofill(f.name, s)}>{s}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : f.type === 'select' ? (
                    <select className="field-select" value={form[f.name]||''} onChange={e => handleFormChange(f.name, e.target.value)}>
                      <option value="">Select {f.label}</option>
                      {f.options?.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : f.type === 'textarea' ? (
                    <textarea className="field-textarea" value={form[f.name]||''} onChange={e => handleFormChange(f.name, e.target.value)} placeholder={`Enter ${f.label.toLowerCase()}...`} />
                  ) : (
                    <input
                      className="field-input"
                      type={f.type || 'text'}
                      value={form[f.name]||''}
                      onChange={e => handleFormChange(f.name, e.target.value)}
                      placeholder={f.type==='date' ? '' : `Enter ${f.label.toLowerCase()}...`}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-submit" disabled={saving}>
                {saving ? '⏳ Saving...' : editEntry ? '💾 Update Entry' : '➕ Add Entry'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Entries Table */}
      <div className="entries-panel">
        <div className="entries-panel-header" style={{ background:`${section.color}10`, borderBottom:`1px solid ${section.color}20` }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <span style={{ fontSize:16 }}>{section.icon}</span>
            <span style={{ fontWeight:700, color:'#0f172a' }}>Entries ({entries.length})</span>
          </div>
          {entries.length > 0 && (
            <div style={{ display:'flex', gap:8 }}>
              <span style={{ padding:'3px 10px', borderRadius:20, background:'rgba(16,185,129,0.12)', color:'#065f46', fontSize:'.72rem', fontWeight:700 }}>✅ {approvedCount}</span>
              <span style={{ padding:'3px 10px', borderRadius:20, background:'rgba(245,158,11,0.12)', color:'#92400e', fontSize:'.72rem', fontWeight:700 }}>⏳ {pendingCount}</span>
              <span style={{ padding:'3px 10px', borderRadius:20, background:'rgba(239,68,68,0.10)', color:'#991b1b', fontSize:'.72rem', fontWeight:700 }}>❌ {rejectedCount}</span>
            </div>
          )}
        </div>

        {entries.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">{section.icon}</div><h3>No entries yet</h3><p>Add the first entry using the form above</p></div>
        ) : (
          <div className="entries-table-wrap">
            <table className="entries-table">
              <thead>
                <tr>
                  <th>#</th>
                  {section.fields.map(f => <th key={f.name}>{f.label}</th>)}
                  <th>Added By</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, i) => (
                  <tr key={entry._id}>
                    <td style={{color:'var(--text-muted)', fontSize:'0.75rem'}}>{i+1}</td>
                    {section.fields.map(f => (
                      <td key={f.name} style={{maxWidth:200}}>
                        <span className="truncate" style={{display:'block'}}>{entry.data?.[f.name] || '—'}</span>
                      </td>
                    ))}
                    <td style={{fontSize:'0.75rem', color:'var(--text-muted)'}}>
                      <div>{entry.createdByName}</div>
                      <div>{entry.createdAt ? formatDistanceToNow(new Date(entry.createdAt), {addSuffix:true}) : ''}</div>
                    </td>
                    <td>
                      <span className={`entry-status-badge ${entry.status}`}>{entry.status}</span>
                      {entry.reviewNote && (
                        <div style={{fontSize:'0.7rem', color:'var(--text-muted)', marginTop:3, maxWidth:120}}>{entry.reviewNote}</div>
                      )}
                    </td>
                    <td>
                      <div className="entry-actions">
                        {(user.role !== 'faculty' || entry.createdBy === user.uid) && (
                          <button className="btn btn-cancel btn-sm btn-icon" onClick={() => startEdit(entry)} title="Edit">✏️</button>
                        )}
                        {(user.role !== 'faculty' || entry.createdBy === user.uid) && (
                          <button className="btn btn-danger btn-sm btn-icon" onClick={() => deleteEntry(entry._id)} title="Delete">🗑️</button>
                        )}
                        {(user.role === 'admin' || user.role === 'coordinator') && (
                          <button className="btn btn-success btn-sm btn-icon" onClick={() => setReviewModal(entry)} title="Review">⚖️</button>
                        )}
                        {entry.versions?.length > 0 && (user.role === 'admin' || user.role === 'coordinator') && (
                          <button className="btn btn-cancel btn-sm btn-icon" onClick={() => setHistoryModal(entry)} title="Version History">📜</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Modal */}
      {reviewModal && (
        <ReviewModal entry={reviewModal} onReview={review} onClose={() => setReviewModal(null)} />
      )}

      {/* History Modal */}
      {historyModal && (
        <HistoryModal entry={historyModal} section={section} onRollback={rollback} onClose={() => setHistoryModal(null)} />
      )}
    </div>
  );
}

function ReviewModal({ entry, onReview, onClose }) {
  const [note, setNote] = useState('');
  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h3>⚖️ Review Entry</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div style={{fontSize:'0.83rem', color:'var(--text-secondary)', marginBottom:16}}>
          By <strong>{entry.createdByName}</strong> · Status: <span className={`entry-status-badge ${entry.status}`}>{entry.status}</span>
        </div>
        <div style={{background:'var(--bg-input)', borderRadius:'var(--radius-sm)', padding:12, marginBottom:16}}>
          {Object.entries(entry.data||{}).map(([k,v]) => (
            <div key={k} style={{fontSize:'0.8rem', marginBottom:4}}>
              <span style={{color:'var(--text-muted)'}}>{k.replace(/_/g,' ')}: </span>
              <span>{v}</span>
            </div>
          ))}
        </div>
        <div className="form-group">
          <label style={{fontSize:'0.8rem', color:'var(--text-secondary)'}}>Review Note (optional)</label>
          <textarea className="field-textarea" value={note} onChange={e => setNote(e.target.value)} placeholder="Add a note..." style={{minHeight:60}} />
        </div>
        <div style={{display:'flex', gap:10, justifyContent:'flex-end'}}>
          <button className="btn btn-danger" onClick={() => onReview(entry._id, 'rejected', note)}>❌ Reject</button>
          <button className="btn btn-success" onClick={() => onReview(entry._id, 'approved', note)}>✅ Approve</button>
        </div>
      </div>
    </div>
  );
}

function HistoryModal({ entry, section, onRollback, onClose }) {
  return (
    <div className="modal-overlay">
      <div className="modal" style={{maxWidth:640}}>
        <div className="modal-header">
          <h3>📜 Version History ({entry.versions?.length} versions)</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        {entry.versions?.length === 0 ? (
          <p style={{color:'var(--text-muted)', fontSize:'0.85rem'}}>No previous versions</p>
        ) : (
          entry.versions?.map((v, i) => (
            <div key={i} style={{
              padding:'12px', marginBottom:8, background:'var(--bg-input)',
              borderRadius:'var(--radius-sm)', border:'1px solid var(--border)'
            }}>
              <div style={{display:'flex', justifyContent:'space-between', marginBottom:6}}>
                <span style={{fontSize:'0.75rem', color:'var(--text-muted)'}}>
                  Version {i + 1} · {v.editedAt ? formatDistanceToNow(new Date(v.editedAt), {addSuffix:true}) : ''}
                </span>
                <button className="btn btn-cancel btn-sm" onClick={() => onRollback(entry._id, i)}>↩ Rollback</button>
              </div>
              {Object.entries(v.data||{}).slice(0,3).map(([k,val]) => (
                <div key={k} style={{fontSize:'0.78rem', color:'var(--text-secondary)'}}>
                  <span style={{color:'var(--text-muted)'}}>{k}: </span>{val}
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
