import React, { useMemo, useState } from 'react';
import { Search, Award, Clock3, GraduationCap, Mail, Phone, CalendarDays, Users, ClipboardList, Trash2 } from 'lucide-react';

const field = { padding: '10px 12px', border: '1px solid #d7e3dd', borderRadius: 10, font: 'inherit', minWidth: 0, width: '100%', boxSizing: 'border-box', background: '#fff', color: '#183a31' };
const banner = { padding: '22px 24px', borderRadius: 18, background: 'linear-gradient(120deg,#0d3b29 0%,#0f4c3a 100%)', border: '1px solid rgba(243,198,79,.38)', borderLeft: '4px solid #f3c64f', boxShadow: '0 10px 26px rgba(11,59,46,.12)' };
const norm = (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
const initials = (name = '') => String(name).trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase() || 'ST';
const dateText = (v) => { const d = v ? new Date(v) : null; return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString() : '—'; };

export default function ParticipationRecords({ programs = [], participation = [], users = [], institution = 'Riphah International University', onUpdate = () => {}, onDelete = () => {} }) {
  const [query, setQuery] = useState('');
  const [universityType, setUniversityType] = useState('all');
  const [status, setStatus] = useState('all');
  const userByEmail = useMemo(() => new Map(users.map(u => [norm(u.email), u])), [users]);
  const enriched = useMemo(() => participation.map((record) => {
    const user = userByEmail.get(norm(record.studentEmail || record.email)) || {};
    const university = record.university || record.institution || user.university || user.institution || '';
    const email = record.studentEmail || record.email || user.email || '';
    const sameUniversity = norm(university) ? norm(university) === norm(institution) : norm(email).endsWith('@riphah.edu.pk');
    const program = programs.find(p => p.id === record.programId || p.title === (record.programTitle || record.programName));
    return { ...record, _user: user, _email: email, _university: university || (sameUniversity ? institution : 'Other University'), _sameUniversity: sameUniversity, _program: program };
  }), [participation, userByEmail, programs, institution]);
  const rows = useMemo(() => enriched.filter(r => {
    const user = r._user || {};
    const name = r.studentName || user.fullName || user.name || '';
    const event = r.programTitle || r.programName || r._program?.title || '';
    const searchable = [name, r._email, r._university, event, r.department, user.department].join(' ').toLowerCase();
    return (universityType === 'all' || (universityType === 'same' && r._sameUniversity) || (universityType === 'other' && !r._sameUniversity)) && (status === 'all' || (r.status || 'Registered') === status) && searchable.includes(query.toLowerCase());
  }), [enriched, universityType, status, query]);
  const sameCount = enriched.filter(r => r._sameUniversity).length;
  const otherCount = enriched.length - sameCount;
  const activePrograms = programs.filter(p => !p.archivedAt && !p.isArchived && p.status !== 'archived').length;
  const totalHours = rows.reduce((sum, r) => sum + (Number(r.hours) || 0), 0);
  const stat = (label, value, icon) => <div key={label} style={{ background: '#fff', border: '1px solid #e0eae4', borderTop: '3px solid #f3c64f', borderRadius: 13, padding: 15, boxShadow: '0 5px 16px rgba(11,59,46,.05)' }}><div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#64766d', fontSize: 12, fontWeight: 700 }}>{icon}{label}</div><div style={{ color: '#0d3b29', fontSize: 27, fontWeight: 900, marginTop: 5 }}>{value}</div></div>;

  return <section style={{ display: 'grid', gap: 16 }}>
    <style>{`@keyframes prRise{from{opacity:0;transform:translateY(15px)}to{opacity:1;transform:translateY(0)}}.pr-card{animation:prRise .48s ease both;transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease}.pr-card:hover{transform:translateY(-4px);box-shadow:0 14px 28px rgba(11,59,46,.12)!important;border-color:rgba(243,198,79,.82)!important}@media(max-width:700px){.pr-filters{grid-template-columns:1fr!important}}`}</style>
    <header style={banner}><span style={{ color: '#f3c64f', fontSize: 11, fontWeight: 900, letterSpacing: '.13em', textTransform: 'uppercase' }}>Community engagement · Administration</span><h2 style={{ margin: '7px 0 0', color: '#fff', fontSize: 24, fontWeight: 850 }}>Participation Records</h2><p style={{ margin: '7px 0 0', color: '#e0ebe5', fontSize: 13 }}>Complete enrolment, university, contact and attendance records for internal and external participants.</p></header>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(155px,1fr))', gap: 11 }}>
      {stat('Total Enrolled', enriched.length, <Users size={15}/>)}
      {stat('Same University', sameCount, <GraduationCap size={15}/>)}
      {stat('External / Other Universities', otherCount, <Users size={15}/>)}
      {stat('Active Events / Programs', activePrograms, <CalendarDays size={15}/>)}
    </div>
    <div style={{ background: '#fff', border: '1px solid #e1eae5', borderRadius: 15, padding: 15 }}>
      <div className="pr-filters" style={{ display: 'grid', gridTemplateColumns: 'minmax(220px,1fr) minmax(175px,230px) minmax(155px,190px)', gap: 10 }}>
        <div style={{ position: 'relative' }}><Search size={16} style={{ position: 'absolute', left: 11, top: 12, color: '#718078' }}/><input style={{ ...field, paddingLeft: 35 }} placeholder="Search name, email, university or event" value={query} onChange={e => setQuery(e.target.value)}/></div>
        <select style={field} value={universityType} onChange={e => setUniversityType(e.target.value)}><option value="all">All universities</option><option value="same">Same University</option><option value="other">Other Universities</option></select>
        <select style={field} value={status} onChange={e => setStatus(e.target.value)}><option value="all">All statuses</option><option>Registered</option><option>Attended</option><option>Absent</option><option>Waitlisted</option></select>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 12, color: '#64766d', fontSize: 12 }}><span><ClipboardList size={14} style={{ verticalAlign: 'middle', marginRight: 5 }}/>Showing {rows.length} of {enriched.length} enrolment record(s)</span><span><Clock3 size={14} style={{ verticalAlign: 'middle', marginRight: 5 }}/>Hours in current results: {totalHours}</span></div>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 14 }}>
      {rows.map((r, index) => {
        const user = r._user || {};
        const name = r.studentName || user.fullName || user.name || 'Student';
        const email = r._email || '—';
        const universityLabel = r._sameUniversity ? 'Same University' : (r._university || 'External / Other University');
        const studentId = r.studentId || r.rollNo || r.sapId || r.externalId || user.studentId || user.sapId || user.rollNo || user.externalId || 'Not provided';
        const department = r.department || user.department || user.program || 'Not provided';
        const semester = r.semester || user.semester || r.year || user.year || 'Not provided';
        const phone = r.phone || user.phone || user.phoneNumber || 'Not provided';
        const programTitle = r.programTitle || r.programName || r._program?.title || 'Community program';
        const state = r.status || 'Registered';
        return <article className="pr-card" key={r.id || `${email}-${r.programId}-${index}`} style={{ background: '#fff', border: '1px solid #e1eae5', borderRadius: 16, padding: 17, boxShadow: '0 5px 17px rgba(11,59,46,.05)', animationDelay: `${Math.min(index, 10) * 48}ms`, display: 'grid', gap: 11 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}><div style={{ width: 48, height: 48, borderRadius: 15, flex: 'none', display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg,#0d3b29,#0f766e)', color: '#f3c64f', fontWeight: 900, fontSize: 15 }}>{initials(name)}</div><div style={{ flex: 1, minWidth: 0 }}><h3 style={{ margin: 0, color: '#123a2d', fontSize: 15, fontWeight: 850 }}>{name}</h3><div style={{ color: '#64766d', fontSize: 11, overflowWrap: 'anywhere', marginTop: 3 }}>{email}</div></div><span style={{ padding: '5px 9px', borderRadius: 99, background: r._sameUniversity ? '#e6f4ec' : '#fff4df', border: `1px solid ${r._sameUniversity ? '#cfe6d8' : '#f0dba9'}`, color: r._sameUniversity ? '#0d6248' : '#8a5b08', fontSize: 10, fontWeight: 850, textAlign: 'center' }}>{universityLabel}</span></div>
          <div style={{ display: 'grid', gap: 7, color: '#52665d', fontSize: 12 }}>
            <div><GraduationCap size={14} style={{ verticalAlign: 'middle', marginRight: 6 }}/><b style={{ color: '#304d41' }}>University:</b> {r._university}</div>
            <div><ClipboardList size={14} style={{ verticalAlign: 'middle', marginRight: 6 }}/><b style={{ color: '#304d41' }}>{r._sameUniversity ? 'Roll No / Student ID:' : 'External ID:'}</b> {studentId}</div>
            <div><b style={{ color: '#304d41' }}>Department / Program:</b> {department}</div>
            <div><b style={{ color: '#304d41' }}>Semester / Year:</b> {semester}</div>
            <div><Mail size={14} style={{ verticalAlign: 'middle', marginRight: 6 }}/>{email}</div>
            <div><Phone size={14} style={{ verticalAlign: 'middle', marginRight: 6 }}/>{phone}</div>
          </div>
          <div style={{ padding: 12, borderRadius: 12, background: '#f5faf6', border: '1px solid #e2eee6' }}>
            <div style={{ color: '#8a6a1e', fontSize: 10, fontWeight: 900, letterSpacing: '.09em', textTransform: 'uppercase' }}>Enrolled event / program</div>
            <b style={{ display: 'block', color: '#123a2d', fontSize: 14, marginTop: 4 }}>{programTitle}</b>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, color: '#64766d', fontSize: 11, marginTop: 7 }}><span><CalendarDays size={12} style={{ verticalAlign: 'middle', marginRight: 4 }}/>Registered: {dateText(r.joinedAt || r.registeredAt || r.createdAt)}</span><span>Role: {r.role || r.participantRole || 'Participant'}</span></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(120px,150px)', gap: 9, alignItems: 'center' }}>
            <div style={{ color: '#52665d', fontSize: 12 }}><b style={{ color: '#304d41' }}>Attendance / participation:</b><div style={{ marginTop: 4, fontWeight: 800, color: state === 'Attended' ? '#087443' : state === 'Absent' ? '#b42318' : '#8a650e' }}>{state}</div><div style={{ color: '#64766d', fontSize: 11, marginTop: 3 }}>{Number(r.hours) || 0} volunteer hour(s){r.leadership ? ' · Leadership' : ''}{r.certificateIssued ? ' · Certificate issued' : ''}</div></div>
            <select aria-label={`Update participation status for ${name}`} style={{ ...field, padding: '8px 9px' }} value={state} onChange={e => onUpdate(r.id, { status: e.target.value })}><option>Registered</option><option>Attended</option><option>Absent</option><option>Waitlisted</option></select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #edf2ef', paddingTop: 9 }}><span style={{ color: '#64766d', fontSize: 11 }}>Record ID: {String(r.id || '—').slice(-18)}</span><button type="button" onClick={() => { if (window.confirm(`Delete the participation record for ${name}?`)) onDelete(r.id); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, border: '1px solid #f2d0ce', background: '#fff5f4', color: '#b42318', borderRadius: 8, padding: '7px 9px', cursor: 'pointer', fontWeight: 750, fontSize: 11 }}><Trash2 size={13}/> Remove</button></div>
        </article>;
      })}
      {!rows.length && <div style={{ gridColumn: '1/-1', padding: 32, textAlign: 'center', color: '#64766d', background: '#fff', border: '1px dashed #cbd9d1', borderRadius: 14 }}>No participation records match the selected search and filters.</div>}
    </div>
  </section>;
}
