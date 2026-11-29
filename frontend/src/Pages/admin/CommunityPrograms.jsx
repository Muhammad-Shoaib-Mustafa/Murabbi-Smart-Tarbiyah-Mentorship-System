import React, { useMemo, useState } from 'react';
import { HeartHandshake, Plus, Pencil, Trash2, Search, CalendarDays, Users, RotateCcw } from 'lucide-react';

const categories = ['Social welfare', 'Volunteering', 'Leadership'];
const blank = { title: '', category: 'Social welfare', description: '' };
const field = { width: '100%', boxSizing: 'border-box', padding: '11px 12px', border: '1px solid #d7e3dd', borderRadius: 10, font: 'inherit', color: '#12333a', background: '#fff', minWidth: 0 };
const card = { background: '#fff', border: '1px solid #e1eae5', borderRadius: 16, padding: 18, boxShadow: '0 5px 18px rgba(11,59,46,.05)' };
const primary = { border: 0, borderRadius: 9, padding: '10px 14px', background: '#0b6b5c', color: '#fff', fontWeight: 750, cursor: 'pointer', display: 'inline-flex', gap: 7, alignItems: 'center' };
const banner = { padding: '22px 24px', borderRadius: 18, background: 'linear-gradient(120deg,#0d3b29 0%,#0f4c3a 100%)', border: '1px solid rgba(243,198,79,.38)', borderLeft: '4px solid #f3c64f', boxShadow: '0 10px 26px rgba(11,59,46,.12)' };

export default function CommunityPrograms({ programs = [], participation = [], onSave = () => {}, onDelete = () => {} }) {
  const [draft, setDraft] = useState(blank);
  const [editingId, setEditingId] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const active = programs.filter((p) => !p.archivedAt && !p.isArchived);
  const filtered = useMemo(() => programs.filter((p) => `${p.title || ''} ${p.category || ''} ${p.description || ''}`.toLowerCase().includes(query.toLowerCase())), [programs, query]);

  const submit = async (event) => {
    event.preventDefault();
    if (!draft.title.trim()) return setError('Please enter a program name.');
    try {
      await onSave({ ...draft, id: editingId || undefined }, Boolean(editingId));
      setDraft(blank); setEditingId(''); setError('');
    } catch (e) { setError(e?.message || 'Could not save this program.'); }
  };
  const edit = (program) => {
    setDraft({ title: program.title || '', category: program.category || categories[0], description: program.description || '' });
    setEditingId(program.id); setError('');
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  };

  return <section className="murabbi-community-admin" style={{ display: 'grid', gap: 16 }}>
    <style>{`
      .murabbi-community-admin .mc-program-card{animation:mcRise .48s ease both;transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease}
      .murabbi-community-admin .mc-program-card:hover{transform:translateY(-4px);box-shadow:0 13px 26px rgba(11,59,46,.11);border-color:rgba(243,198,79,.75)!important}
      @keyframes mcRise{from{opacity:0;transform:translateY(13px)}to{opacity:1;transform:translateY(0)}}
      @media(max-width:650px){.murabbi-community-admin .mc-program-filters{grid-template-columns:1fr!important}}
    `}</style>
    <header style={banner}>
      <span style={{ display: 'block', color: '#f3c64f', fontSize: 11, fontWeight: 900, letterSpacing: '.13em', textTransform: 'uppercase' }}>Community engagement</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 6 }}><HeartHandshake color="#f3c64f" size={25}/><h2 style={{ margin: 0, color: '#fff', fontSize: 24, fontWeight: 850 }}>Community Programs</h2></div>
      <p style={{ margin: '7px 0 0', color: '#e0ebe5', fontSize: 13, lineHeight: 1.55 }}>Create and manage welfare, volunteering and leadership initiatives from System Analytics.</p>
    </header>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(155px,1fr))', gap: 11 }}>
      {[['Active programs', active.length], ['All programs', programs.length], ['Student registrations', participation.length], ['Unique participants', new Set(participation.map(r => String(r.studentEmail || r.email || '').toLowerCase()).filter(Boolean)).size]].map(([label, value]) => <div key={label} style={{ ...card, padding: 15, borderTop: '3px solid #f3c64f' }}><div style={{ color: '#64766d', fontSize: 12, fontWeight: 650 }}>{label}</div><div style={{ color: '#0d3b29', fontSize: 27, fontWeight: 900, marginTop: 4 }}>{value}</div></div>)}
    </div>
    <form onSubmit={submit} style={card}>
      <h3 style={{ margin: '0 0 14px', color: '#0d3b29', fontSize: 17 }}>{editingId ? 'Edit community program' : 'Create a community program'}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(180px,1fr) minmax(180px,240px)', gap: 10 }}>
        <input style={field} placeholder="Program title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })}/>
        <select style={field} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>{categories.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <textarea style={{ ...field, marginTop: 10, minHeight: 86, resize: 'vertical' }} placeholder="Describe the purpose and expected student contribution" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })}/>
      {error && <p role="alert" style={{ color: '#b42318', fontSize: 13, margin: '9px 0 0' }}>{error}</p>}
      <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}><button style={primary} type="submit"><Plus size={16}/>{editingId ? 'Save changes' : 'Add program'}</button>{editingId && <button type="button" style={{ ...primary, background: '#e8efeb', color: '#334155' }} onClick={() => { setDraft(blank); setEditingId(''); setError(''); }}><RotateCcw size={14}/> Cancel edit</button>}</div>
    </form>
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}><div><h3 style={{ margin: 0, color: '#0d3b29' }}>Program directory</h3><p style={{ margin: '5px 0 0', color: '#64766d', fontSize: 12 }}>Edit or archive programs without removing their participation history.</p></div><div style={{ position: 'relative', minWidth: 230 }}><Search size={15} style={{ position: 'absolute', left: 10, top: 12, color: '#64748b' }}/><input style={{ ...field, paddingLeft: 32 }} placeholder="Search programs" value={query} onChange={(e) => setQuery(e.target.value)}/></div></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(245px,1fr))', gap: 12, marginTop: 15 }}>
        {filtered.map((p, index) => <article className="mc-program-card" key={p.id} style={{ border: '1px solid #e1eae5', borderRadius: 13, padding: 16, display: 'grid', gap: 8, background: '#fff', animationDelay: `${Math.min(index, 8) * 55}ms` }}>
          <span style={{ color: p.archivedAt || p.isArchived ? '#64748b' : '#087665', fontSize: 11, fontWeight: 850 }}>{p.archivedAt || p.isArchived ? 'ARCHIVED · ' : ''}{p.category || 'Community'}</span>
          <h4 style={{ margin: 0, color: '#12343a', fontSize: 16 }}>{p.title || 'Untitled program'}</h4>
          <p style={{ margin: 0, color: '#64748b', fontSize: 13, lineHeight: 1.5 }}>{p.description || p.details || 'No description added yet.'}</p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', color: '#64748b', fontSize: 12 }}><span><Users size={13} style={{ verticalAlign: 'middle' }}/> {participation.filter((r) => r.programId === p.id || r.programTitle === p.title).length} registered</span>{p.date && <span><CalendarDays size={13} style={{ verticalAlign: 'middle' }}/> {p.date}</span>}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 4 }}>
            {p.archivedAt || p.isArchived ? <button style={primary} type="button" onClick={() => onSave({ ...p, archivedAt: null, isArchived: false }, true)}>Restore</button> : <><button style={primary} type="button" onClick={() => edit(p)}><Pencil size={14}/> Edit</button><button style={{ ...primary, background: '#b42318' }} type="button" onClick={() => { if (window.confirm(`Archive ${p.title}? Existing student records will be preserved.`)) onDelete(p.id); }}><Trash2 size={14}/> Archive</button></>}
          </div>
        </article>)}
        {!filtered.length && <p style={{ color: '#64748b', gridColumn: '1/-1', textAlign: 'center', padding: 20 }}>No programs match your search.</p>}
      </div>
    </div>
  </section>;
}
