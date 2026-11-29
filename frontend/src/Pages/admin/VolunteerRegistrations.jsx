import React, { useMemo, useState } from 'react';
import { Search, Users, Download, CalendarDays, Mail, Phone, GraduationCap, ClipboardList } from 'lucide-react';

const field = { padding: '10px 12px', border: '1px solid #d7e3dd', borderRadius: 10, font: 'inherit', minWidth: 0, width: '100%', boxSizing: 'border-box', background: '#fff', color: '#183a31' };
const banner = { padding: '22px 24px', borderRadius: 18, background: 'linear-gradient(120deg,#0d3b29 0%,#0f4c3a 100%)', border: '1px solid rgba(243,198,79,.38)', borderLeft: '4px solid #f3c64f', boxShadow: '0 10px 26px rgba(11,59,46,.12)' };
const chip = { display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 9px', borderRadius: 99, fontSize: 11, fontWeight: 800, background: '#e7f4ec', color: '#0d6248', border: '1px solid #d5e8dc' };
const norm = (v) => String(v || '').trim().toLowerCase();
const dateText = (v) => { const d = v ? new Date(v) : null; return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString() : '—'; };
const initials = (name = '') => String(name).trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase() || 'ST';

export default function VolunteerRegistrations({ programs = [], participation = [], users = [], onUpdate = () => {} }) {
  const [query, setQuery] = useState('');
  const [programId, setProgramId] = useState('all');
  const [status, setStatus] = useState('all');
  const userByEmail = useMemo(() => new Map(users.map(u => [norm(u.email), u])), [users]);
  const rows = useMemo(() => participation.filter((r) => {
    const user = userByEmail.get(norm(r.studentEmail || r.email)) || {};
    const text = [r.studentName, r.studentEmail, r.programTitle, r.university, user.fullName, user.email, user.university, user.department].join(' ').toLowerCase();
    return (programId === 'all' || r.programId === programId || r.programTitle === programId) && (status === 'all' || (r.status || 'Registered') === status) && text.includes(query.toLowerCase());
  }), [participation, programId, status, query, userByEmail]);
  const exportCsv = () => {
    const values = [['Student','Email','University','Student ID','Department','Semester','Phone','Program','Registered At','Status'], ...rows.map(r => { const u = userByEmail.get(norm(r.studentEmail || r.email)) || {}; return [r.studentName || u.fullName, r.studentEmail || r.email, r.university || u.university, r.studentId || r.rollNo || u.studentId || u.sapId, r.department || u.department, r.semester || u.semester, r.phone || u.phone, r.programTitle, r.joinedAt, r.status || 'Registered']; })];
    const csv = values.map(row => row.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' })); a.download = 'murabbi-volunteer-registrations.csv'; a.click(); URL.revokeObjectURL(a.href);
  };
  const stat = (label, value) => <div key={label} style={{ background: '#fff', border: '1px solid #e0eae4', borderTop: '3px solid #f3c64f', borderRadius: 13, padding: 15, boxShadow: '0 5px 16px rgba(11,59,46,.05)' }}><div style={{ color: '#64766d', fontSize: 12, fontWeight: 650 }}>{label}</div><div style={{ color: '#0d3b29', fontSize: 27, fontWeight: 900, marginTop: 3 }}>{value}</div></div>;

  return <section style={{ display: 'grid', gap: 16 }}>
    <style>{`@keyframes vrRise{from{opacity:0;transform:translateY(13px)}to{opacity:1;transform:translateY(0)}}.vr-card{animation:vrRise .45s ease both;transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease}.vr-card:hover{transform:translateY(-4px);box-shadow:0 13px 26px rgba(11,59,46,.11)!important;border-color:rgba(243,198,79,.8)!important}@media(max-width:650px){.vr-filters{grid-template-columns:1fr!important}}`}</style>
    <header style={banner}><span style={{ color: '#f3c64f', fontSize: 11, fontWeight: 900, letterSpacing: '.13em', textTransform: 'uppercase' }}>Community engagement · Administration</span><h2 style={{ margin: '7px 0 0', color: '#fff', fontSize: 24, fontWeight: 850 }}>Volunteer Registrations</h2><p style={{ margin: '7px 0 0', color: '#e0ebe5', fontSize: 13 }}>Review registrations, participant details and enrolment status from the existing Murabbi participation records.</p></header>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(155px,1fr))', gap: 11 }}>{stat('Total registrations', participation.length)}{stat('Showing results', rows.length)}{stat('Registered', participation.filter(r => (r.status || 'Registered') === 'Registered').length)}{stat('Attended', participation.filter(r => r.status === 'Attended').length)}</div>
    <div style={{ background: '#fff', border: '1px solid #e1eae5', borderRadius: 15, padding: 15 }}>
      <div className="vr-filters" style={{ display: 'grid', gridTemplateColumns: 'minmax(200px,1fr) minmax(180px,240px) minmax(150px,190px) auto', gap: 10, alignItems: 'center' }}>
        <div style={{ position: 'relative' }}><Search size={16} style={{ position: 'absolute', left: 11, top: 12, color: '#718078' }}/><input style={{ ...field, paddingLeft: 35 }} placeholder="Search name, email, university or event" value={query} onChange={e => setQuery(e.target.value)}/></div>
        <select style={field} value={programId} onChange={e => setProgramId(e.target.value)}><option value="all">All programs / events</option>{programs.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
        <select style={field} value={status} onChange={e => setStatus(e.target.value)}><option value="all">All statuses</option><option>Registered</option><option>Attended</option><option>Absent</option><option>Waitlisted</option></select>
        <button type="button" onClick={exportCsv} style={{ border: 0, borderRadius: 9, padding: '11px 13px', background: '#f3c64f', color: '#173b2b', fontWeight: 850, cursor: 'pointer', whiteSpace: 'nowrap' }}><Download size={14} style={{ verticalAlign: 'middle', marginRight: 6 }}/>Export CSV</button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#64766d', fontSize: 12, marginTop: 13 }}><Users size={15}/> {rows.length} registration(s) matched</div>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(285px,1fr))', gap: 13 }}>
      {rows.map((r, i) => {
        const user = userByEmail.get(norm(r.studentEmail || r.email)) || {};
        const name = r.studentName || user.fullName || 'Student';
        const email = r.studentEmail || r.email || user.email || '—';
        const university = r.university || user.university || 'Riphah International University';
        const studentId = r.studentId || r.rollNo || r.sapId || user.studentId || user.sapId || user.rollNo || '—';
        const statusValue = r.status || 'Registered';
        return <article className="vr-card" key={r.id || `${email}-${r.programId}-${i}`} style={{ background: '#fff', border: '1px solid #e1eae5', borderRadius: 15, padding: 16, boxShadow: '0 5px 17px rgba(11,59,46,.05)', animationDelay: `${Math.min(i, 8) * 45}ms`, display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}><div style={{ width: 44, height: 44, borderRadius: 14, background: 'linear-gradient(135deg,#0d3b29,#0f766e)', color: '#f3c64f', display: 'grid', placeItems: 'center', fontWeight: 900 }}>{initials(name)}</div><div style={{ minWidth: 0, flex: 1 }}><h3 style={{ margin: 0, color: '#123a2d', fontSize: 15 }}>{name}</h3><div style={{ color: '#64766d', fontSize: 11, overflowWrap: 'anywhere' }}>{email}</div></div><span style={{ ...chip, background: statusValue === 'Attended' ? '#e7f5ec' : statusValue === 'Absent' ? '#fff1f0' : '#fff8e5', color: statusValue === 'Absent' ? '#b42318' : '#0d6248' }}>{statusValue}</span></div>
          <div style={{ color: '#52665d', fontSize: 12, display: 'grid', gap: 7 }}><div><GraduationCap size={14} style={{ verticalAlign: 'middle', marginRight: 6 }}/>{university}</div><div><ClipboardList size={14} style={{ verticalAlign: 'middle', marginRight: 6 }}/>ID: {studentId} · {r.department || user.department || 'Department not set'} · {r.semester || user.semester || 'Year not set'}</div><div><Mail size={14} style={{ verticalAlign: 'middle', marginRight: 6 }}/>{email}</div><div><Phone size={14} style={{ verticalAlign: 'middle', marginRight: 6 }}/>{r.phone || user.phone || 'Phone not provided'}</div></div>
          <div style={{ padding: 12, borderRadius: 11, background: '#f5faf6', border: '1px solid #e3eee7' }}><div style={{ color: '#8a6a1e', fontSize: 10, fontWeight: 900, letterSpacing: '.08em', textTransform: 'uppercase' }}>Enrolled program / event</div><b style={{ display: 'block', color: '#123a2d', marginTop: 4, fontSize: 14 }}>{r.programTitle || r.programName || 'Community program'}</b><div style={{ color: '#64766d', fontSize: 11, marginTop: 5 }}><CalendarDays size={13} style={{ verticalAlign: 'middle', marginRight: 5 }}/>Registered {dateText(r.joinedAt || r.registeredAt)}</div></div>
          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, color: '#52665d', fontSize: 12, fontWeight: 700 }}>Registration status<select style={{ ...field, width: 145, padding: '7px 9px' }} value={statusValue} onChange={e => onUpdate(r.id, { status: e.target.value })}><option>Registered</option><option>Attended</option><option>Absent</option><option>Waitlisted</option></select></label>
        </article>;
      })}
      {!rows.length && <div style={{ gridColumn: '1/-1', padding: 30, textAlign: 'center', color: '#64766d', background: '#fff', border: '1px dashed #cbd9d1', borderRadius: 14 }}>No volunteer registrations match the selected filters.</div>}
    </div>
  </section>;
}
