import React, { useState } from 'react';
import { UserPlus, Pencil, X } from 'lucide-react';

export function AdminAddUser({ users, onAdd, cardStyle, cardTitleStyle, inputStyle, btnPrimary }) {
  const blank = { role: 'mentee', fullName: '', email: '', department: '', phone: '', password: '' };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const submit = async (e) => {
    e.preventDefault();
    const em = f.email.trim().toLowerCase();
    if (!/^[A-Za-z][A-Za-z .'-]{1,79}$/.test(f.fullName.trim())) return setErr('Enter a valid full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return setErr('Enter a valid email address.');
    if (users.some((x) => String(x.email || '').trim().toLowerCase() === em)) return setErr('An account with this email already exists.');
    if (!/^(?=[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(f.password)) return setErr('Temporary password: 8+ characters, start uppercase, include a number and a symbol.');
    setErr('');
    setBusy(true);
    try {
      const created = await onAdd({ id: `admin-${Date.now()}`, role: f.role, email: em, password: f.password, fullName: f.fullName.trim(), department: f.department.trim(), phone: f.phone.trim(), rollNo: '', semester: '', gpa: '', avatar: '', mentorEmail: '', createdAt: new Date().toISOString(), manuallyAdded: true });
      if (created === false) return;
      setF(blank);
    } catch (error) {
      setErr(error.message || 'Unable to create this account.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="admin-add-user-heading-card" style={{ ...cardStyle, marginBottom: '18px', background: 'linear-gradient(120deg,#ffffff 0%,#f5f9f7 100%)', border: '1px solid #e2e8f0', borderLeft: '4px solid #F3C64F', borderRadius: '18px', padding: '20px', boxShadow: '0 8px 22px rgba(11,59,46,.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '42px', height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '12px', background: 'rgba(15,61,46,.08)', flexShrink: 0 }}><UserPlus size={20} color="#0f3d2e" /></div>
          <div><h3 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: '#0f3d2e', letterSpacing: '-.02em' }}>Add a user</h3><p style={{ fontSize: '12px', color: '#64748b', margin: '5px 0 0' }}>Create a student, mentor, coordinator or admin account with a temporary password.</p></div>
        </div>
      </div>
      <form onSubmit={submit} style={{ ...cardStyle, border: '1px solid #e2e8f0', borderRadius: '17px', background: '#fff', boxShadow: '0 6px 18px rgba(11,59,46,.045)', padding: '20px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: '10px' }}>
        <select style={inputStyle} value={f.role} onChange={(e) => set('role', e.target.value)}><option value="mentee">Student</option><option value="mentor">Mentor</option><option value="coordinator">Coordinator</option><option value="admin">Admin</option></select>
        <input style={inputStyle} placeholder="Full name" value={f.fullName} onChange={(e) => set('fullName', e.target.value)} />
        <input style={inputStyle} placeholder="Email" value={f.email} onChange={(e) => set('email', e.target.value)} />
        <input style={inputStyle} placeholder="Department" value={f.department} onChange={(e) => set('department', e.target.value)} />
        <input style={inputStyle} placeholder="Phone (optional)" value={f.phone} onChange={(e) => set('phone', e.target.value)} />
        <input style={inputStyle} type="text" placeholder="Temporary password" value={f.password} onChange={(e) => set('password', e.target.value)} />
      </div>
      {err && <p style={{ color: '#b91c1c', fontSize: '13px', fontWeight: 600, margin: '10px 0 0' }}>{err}</p>}
      <button type="submit" disabled={busy} style={{ ...btnPrimary, marginTop: '14px', opacity: busy ? 0.7 : 1, cursor: busy ? 'wait' : 'pointer' }}>{busy ? 'Creating account…' : 'Create account'}</button>
      {['mentee', 'mentor'].includes(f.role) && <p style={{ color: '#64766d', fontSize: '11px', lineHeight: 1.5, margin: '9px 0 0' }}>Student and Mentor accounts receive an email verification code and cannot sign in until the code is confirmed.</p>}
      </form>
    </>
  );
}
export function EditUserModal({ user, onSave, onClose, cardStyle, cardTitleStyle, inputStyle, btnPrimary, btnGhost, labelStyle, SEMESTERS, MENTOR_CATEGORIES, CategoryPicker }) {
  const [f, setF] = useState({ fullName: user.fullName || '', department: user.department || '', phone: user.phone || '', rollNo: user.rollNo || '', semester: user.semester || '', capacity: user.capacity || '', category: user.category || '', categories: user.categories || [] });
  const [err, setErr] = useState('');
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const save = () => {
    if (!/^[A-Za-z][A-Za-z .'-]{1,79}$/.test(f.fullName.trim())) return setErr('Enter a valid full name.');
    if (f.capacity && (isNaN(f.capacity) || Number(f.capacity) < 1)) return setErr('Capacity must be a positive number.');
    onSave(user.email, { fullName: f.fullName.trim(), department: f.department.trim(), phone: f.phone.trim(), ...(user.role === 'mentee' ? { rollNo: f.rollNo.trim(), semester: f.semester, category: f.category } : {}), ...(user.role === 'mentor' ? { categories: f.categories } : {}), ...(user.role === 'mentor' && f.capacity ? { capacity: String(f.capacity) } : {}) });
  };
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.55)', zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }} onClick={onClose}>
      <div style={{ ...cardStyle, width: '100%', maxWidth: '460px' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h3 style={cardTitleStyle}><Pencil size={18} color="#0b6b5c" /> Edit user</h3><button type="button" onClick={onClose} style={{ background: 'none', border: 0, cursor: 'pointer' }}><X size={18} /></button></div>
        <p style={{ fontSize: '12px', color: '#64748b', margin: '6px 0 14px' }}>{user.email} · {user.role}</p>
        <div style={{ display: 'grid', gap: '10px' }}>
          <div><label style={labelStyle}>FULL NAME</label><input style={inputStyle} value={f.fullName} onChange={(e) => set('fullName', e.target.value)} /></div>
          <div><label style={labelStyle}>DEPARTMENT</label><input style={inputStyle} value={f.department} onChange={(e) => set('department', e.target.value)} /></div>
          <div><label style={labelStyle}>PHONE</label><input style={inputStyle} value={f.phone} onChange={(e) => set('phone', e.target.value)} /></div>
          {user.role === 'mentee' && <><div><label style={labelStyle}>ROLL / SAP ID</label><input style={inputStyle} value={f.rollNo} onChange={(e) => set('rollNo', e.target.value.replace(/[^0-9]/g, ''))} /></div>
            <div><label style={labelStyle}>SEMESTER</label><select style={inputStyle} value={f.semester} onChange={(e) => set('semester', e.target.value)}><option value="">Not set</option>{SEMESTERS.map((x) => <option key={x}>{x}</option>)}</select></div></>}
          {user.role === 'mentee' && <div><label style={labelStyle}>CATEGORY</label><select style={inputStyle} value={f.category} onChange={(e) => set('category', e.target.value)}><option value="">Not set</option>{MENTOR_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}</select></div>}
          {user.role === 'mentor' && <div><label style={labelStyle}>MENTORING CATEGORIES</label><CategoryPicker value={f.categories} onChange={(v) => set('categories', v)} /></div>}
          {user.role === 'mentor' && <div><label style={labelStyle}>MENTEE CAPACITY</label><input style={inputStyle} value={f.capacity} onChange={(e) => set('capacity', e.target.value)} placeholder="e.g. 8" /></div>}
        </div>
        {err && <p style={{ color: '#b91c1c', fontSize: '13px', fontWeight: 600, margin: '10px 0 0' }}>{err}</p>}
        <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}><button type="button" style={btnPrimary} onClick={save}>Save changes</button><button type="button" style={btnGhost} onClick={onClose}>Cancel</button></div>
      </div>
    </div>
  );
}



// Default export for compatibility with default-import consumers.
export default { AdminAddUser, EditUserModal };
