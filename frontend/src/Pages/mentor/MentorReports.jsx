import React, { useMemo, useState } from 'react';
import { apiRequest } from '../../services/api';
import {
  Users, CalendarDays, CheckCircle2, Award, BookOpen, Download,
  FileSpreadsheet, FileText, Eye, X, Mail, GraduationCap, Target,
  Clock3, MessageSquareText, TrendingUp, Hash, Star,
} from 'lucide-react';

const EMERALD = '#0d3b29';
const GOLD = '#f3c63f';
const MUTED = '#e2ece6';

const asText = (value, fallback = 'Not provided') => {
  if (value === null || value === undefined || value === '') return fallback;
  return String(value);
};

const headingCard = {
  display: 'flex', alignItems: 'flex-start', gap: 14, padding: '20px 22px',
  background: EMERALD, border: '1px solid rgba(243,198,63,.48)',
  borderLeft: `5px solid ${GOLD}`, borderRadius: 16,
  boxShadow: '0 10px 24px rgba(13,59,41,.12)',
};

const actionButton = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
  minHeight: 40, padding: '9px 13px', borderRadius: 10,
  border: '1px solid #cbdcd2', background: '#fff', color: EMERALD,
  fontWeight: 800, fontSize: 12, cursor: 'pointer',
  transition: 'all .2s ease', boxShadow: '0 2px 5px rgba(13,59,41,.05)',
};

function Heading({ eyebrow, title, subtitle, icon: Icon }) {
  return (
    <div style={headingCard}>
      {Icon && <span style={{ width: 42, height: 42, flex: '0 0 42px', display: 'grid', placeItems: 'center', borderRadius: 12, background: 'rgba(243,198,63,.14)', color: GOLD }}><Icon size={21} /></span>}
      <div style={{ minWidth: 0 }}>
        <div style={{ color: GOLD, fontSize: 10, fontWeight: 900, letterSpacing: '.15em', textTransform: 'uppercase', marginBottom: 5 }}>{eyebrow}</div>
        <h2 style={{ margin: 0, color: '#ffffff', fontSize: 'clamp(18px,2vw,23px)', lineHeight: 1.25, fontWeight: 850 }}>{title}</h2>
        {subtitle && <p style={{ margin: '7px 0 0', color: MUTED, fontSize: 13, lineHeight: 1.55 }}>{subtitle}</p>}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, accent, index }) {
  return (
    <div className="mr-stat-card" style={{ background: '#fff', border: '1px solid #dce9e1', borderRadius: 16, padding: '17px 18px', display: 'flex', alignItems: 'center', gap: 13, minWidth: 0, boxShadow: '0 5px 18px rgba(13,59,41,.055)', animation: `mr-rise .42s ease both`, animationDelay: `${index * 75}ms`, transition: 'transform .2s ease,box-shadow .2s ease' }}>
      <span style={{ width: 43, height: 43, flex: '0 0 43px', borderRadius: 13, display: 'grid', placeItems: 'center', color: accent, background: `${accent}16` }}><Icon size={21} strokeWidth={2.2} /></span>
      <div style={{ minWidth: 0 }}><div style={{ color: '#60766a', fontSize: 11, fontWeight: 800, letterSpacing: '.04em' }}>{label}</div><div style={{ color: EMERALD, fontSize: 25, lineHeight: 1.2, fontWeight: 900, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>{value}</div></div>
    </div>
  );
}

function DetailField({ label, value, icon: Icon }) {
  return <div style={{ background: '#f6faf7', border: '1px solid #e2ece6', borderRadius: 11, padding: '11px 12px', minWidth: 0 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#64766d', fontSize: 10, fontWeight: 900, letterSpacing: '.06em', textTransform: 'uppercase' }}>{Icon && <Icon size={13} />}{label}</div>
    <div style={{ color: '#173b2b', fontSize: 13, fontWeight: 750, marginTop: 5, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{asText(value)}</div>
  </div>;
}

function DetailsModal({ item, session, student, onClose }) {
  if (!item) return null;
  const goalStats = student?.st || {};
  const score = goalStats.score ?? student?.score;
  const feedbackText = item.text || item.feedback || session?.feedback || session?.mentorNotes;
  const rating = item.rating ?? session?.rating;
  const fullName = student?.fullName || session?.menteeName || item.menteeName;
  const sessionInfo = session || {};
  return (
    <div role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} style={{ position: 'fixed', inset: 0, zIndex: 20000, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(3,22,15,.68)', backdropFilter: 'blur(4px)' }}>
      <section role="dialog" aria-modal="true" aria-labelledby="mr-detail-title" style={{ width: 'min(760px,100%)', maxHeight: 'min(88vh,900px)', overflowY: 'auto', background: '#fff', color: '#173b2b', borderRadius: 20, boxShadow: '0 28px 90px rgba(0,0,0,.32)', border: '1px solid #d8e7de' }}>
        <header style={{ position: 'sticky', top: 0, zIndex: 1, background: EMERALD, padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, borderBottom: `3px solid ${GOLD}` }}>
          <div><div style={{ color: GOLD, fontSize: 10, fontWeight: 900, letterSpacing: '.14em' }}>MENTORSHIP RECORD • DETAILS</div><h2 id="mr-detail-title" style={{ color: '#fff', margin: '5px 0 0', fontSize: 20, lineHeight: 1.25 }}>{asText(fullName, 'Student report')}</h2><p style={{ color: MUTED, margin: '5px 0 0', fontSize: 12 }}>{asText(sessionInfo.topic, 'Tarbiyah progress record')}</p></div>
          <button type="button" aria-label="Close details" onClick={onClose} style={{ ...actionButton, width: 38, minWidth: 38, height: 38, padding: 0, background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.3)', color: '#fff' }}><X size={18} /></button>
        </header>
        <div style={{ padding: 20, display: 'grid', gap: 18 }}>
          <div><h3 style={{ margin: '0 0 10px', fontSize: 13, color: EMERALD }}>Student information</h3><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 9 }}>
            <DetailField label="Student name" value={fullName} icon={GraduationCap} /><DetailField label="Roll number" value={student?.rollNo} icon={Hash} /><DetailField label="Email" value={student?.email || item.menteeEmail} icon={Mail} /><DetailField label="Department" value={student?.department} icon={BookOpen} /><DetailField label="Semester" value={student?.semester} icon={CalendarDays} />
          </div></div>
          <div><h3 style={{ margin: '0 0 10px', fontSize: 13, color: EMERALD }}>Session information</h3><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 9 }}>
            <DetailField label="Session topic" value={sessionInfo.topic || item.topic} icon={MessageSquareText} /><DetailField label="Date" value={sessionInfo.date || item.date || item.createdAt?.slice?.(0,10)} icon={CalendarDays} /><DetailField label="Time" value={sessionInfo.time} icon={Clock3} /><DetailField label="Status" value={sessionInfo.status} icon={CheckCircle2} /><DetailField label="Mode" value={sessionInfo.mode} icon={BookOpen} /><DetailField label="Rating" value={rating == null ? 'Not rated' : `${rating} / 5`} icon={Star} />
          </div></div>
          <div><h3 style={{ margin: '0 0 10px', fontSize: 13, color: EMERALD }}>Goal progress & Tarbiyah score</h3><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(145px,1fr))', gap: 9 }}>
            <DetailField label="Goals completed" value={goalStats.done} icon={CheckCircle2} /><DetailField label="Total goals" value={goalStats.total} icon={Target} /><DetailField label="Tarbiyah score" value={score == null ? undefined : `${score}%`} icon={TrendingUp} /><DetailField label="Sessions completed" value={goalStats.attended} icon={CalendarDays} />
          </div></div>
          <div><h3 style={{ margin: '0 0 8px', fontSize: 13, color: EMERALD }}>Complete feedback notes / next steps</h3><div style={{ background: '#f6faf7', border: '1px solid #dce9e1', borderRadius: 12, padding: 14, color: '#29483a', fontSize: 13, lineHeight: 1.7, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', minHeight: 58 }}>{asText(feedbackText, 'No feedback notes have been saved for this record.')}</div></div>
          {sessionInfo.description && <div><h3 style={{ margin: '0 0 8px', fontSize: 13, color: EMERALD }}>Session description</h3><p style={{ margin: 0, color: '#40594d', fontSize: 13, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>{sessionInfo.description}</p></div>}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button type="button" onClick={onClose} style={{ ...actionButton, background: EMERALD, color: '#fff', borderColor: EMERALD, padding: '10px 18px' }}>Close details</button></div>
        </div>
      </section>
    </div>
  );
}

export default function MentorReports({
  role, tab, feedbackSession, setFeedbackSession, mentorFeedbackMine = [],
  setFeedbackText, setFeedbackRating, feedbackText, feedbackRating,
  inputStyle = {}, mentorSessions = [], btnPrimary = {}, setNotice,
  setMentorFeedback, u = {}, myMentees = [], metricCardStyle,
  metricLabelStyle, metricValueStyle, avgScore = 0, cardStyle = {},
  cardTitleStyle = {}, exportCsv, ExportBar, menteeStats = [],
  thStyle = {}, tdStyle = {}, refreshSessions,
}) {
  const [detail, setDetail] = useState(null);
  const [saving, setSaving] = useState(false);

  const completedSessions = useMemo(() => mentorSessions.filter((s) => s.status === 'completed'), [mentorSessions]);
  const selectedSession = useMemo(() => mentorSessions.find((s) => String(s.id) === String(feedbackSession)), [mentorSessions, feedbackSession]);
  const reportRows = useMemo(() => menteeStats.map((student) => ({
    ...student,
    sessions: mentorSessions.filter((s) => String(s.menteeEmail || '').toLowerCase() === String(student.email || '').toLowerCase()),
  })), [menteeStats, mentorSessions]);
  const totalSessions = mentorSessions.length;
  const completedCount = completedSessions.length;

  const saveFeedback = async () => {
    const session = mentorSessions.find((s) => String(s.id) === String(feedbackSession) && s.status === 'completed');
    if (!session || !String(feedbackText || '').trim()) {
      setNotice?.({ type: 'error', text: 'Select a completed session and enter feedback.' });
      return;
    }
    const entry = {
      sessionId: session.id,
      mentorEmail: u.email,
      menteeEmail: session.menteeEmail,
      rating: Number(feedbackRating),
      text: String(feedbackText).trim(),
      createdAt: new Date().toISOString(),
    };
    setSaving(true);
    try {
      if (session.backendId) {
        await apiRequest(`/sessions/${session.backendId}/notes`, {
          method: 'PATCH',
          body: JSON.stringify({ mentorFeedback: entry.text, mentorRating: entry.rating || null }),
        });
        await refreshSessions?.();
      }
      setMentorFeedback?.((prev) => [entry, ...(Array.isArray(prev) ? prev.filter((f) => !(String(f.sessionId) === String(session.id) && f.mentorEmail === u.email)) : [])]);
      setNotice?.({ type: 'success', text: 'Session feedback saved. The student can see it on their sessions page.' });
    } catch (error) {
      setNotice?.({ type: 'error', text: `Feedback was not saved: ${error.message}` });
    } finally {
      setSaving(false);
    }
  };

  if (role !== 'mentor' || tab !== 'reports') return null;

  const reportHeaders = ['Name', 'Roll No', 'Email', 'Goals Completed', 'Total Goals', 'Tarbiyah Score %', 'Sessions Completed'];
  const reportExportRows = menteeStats.map((x) => [x.fullName, x.rollNo || '', x.email, x.st?.done ?? 0, x.st?.total ?? 0, x.st?.score ?? 0, x.st?.attended ?? 0]);

  return (
    <div className="mentor-reports-page" style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%', minWidth: 0 }}>
      <style>{`
        @keyframes mr-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        .mr-stat-card:hover{transform:translateY(-4px) scale(1.012);box-shadow:0 12px 26px rgba(13,59,41,.11)!important}
        .mr-action:hover{transform:translateY(-2px);box-shadow:0 8px 16px rgba(13,59,41,.12)}
        .mr-action:active{transform:translateY(0) scale(.97)}
        .mr-field{transition:border-color .2s ease,box-shadow .2s ease,background .2s ease}
        .mr-field:focus{outline:none!important;border-color:#0d6b4b!important;box-shadow:0 0 0 3px rgba(13,107,75,.13)!important;background:#fff!important}
        .mr-report-row:hover{background:#f4faf6!important}
        @media(max-width:720px){.mr-report-table-wrap{overflow-x:auto}.mr-report-table{min-width:680px}.mr-report-heading-actions{width:100%;justify-content:flex-start!important}}
        @media(prefers-reduced-motion:reduce){.mr-stat-card,.mr-action,.mr-field{animation:none!important;transition:none!important}}
      `}</style>

      <Heading eyebrow="FACULTY MENTOR PORTAL • REPORTS" title="Session Feedback & Student Follow-up" subtitle="Record meaningful outcomes from completed mentorship sessions, capture agreed next steps, and keep student follow-up connected to the session." icon={MessageSquareText} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 13 }}>
        <StatCard index={0} icon={Users} label="Mentees" value={myMentees.length} accent="#0d8060" />
        <StatCard index={1} icon={CalendarDays} label="Total Sessions" value={totalSessions} accent="#b98716" />
        <StatCard index={2} icon={CheckCircle2} label="Completed" value={completedCount} accent="#16845b" />
        <StatCard index={3} icon={Award} label="Avg Tarbiyah" value={`${avgScore}%`} accent="#9b7417" />
      </div>

      <section style={{ ...cardStyle, background: '#fff', border: '1px solid #dce9e1', borderRadius: 17, padding: 'clamp(16px,2.5vw,23px)', boxShadow: '0 6px 20px rgba(13,59,41,.055)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 15 }}><span style={{ width: 36, height: 36, borderRadius: 11, display: 'grid', placeItems: 'center', background: '#eaf4ee', color: EMERALD }}><MessageSquareText size={18} /></span><div><h3 style={{ ...cardTitleStyle, margin: 0, color: EMERALD, fontSize: 17 }}>Session feedback form</h3><p style={{ margin: '4px 0 0', color: '#66796f', fontSize: 12 }}>Feedback is linked to a completed session. The student can read this feedback. Keep confidential counseling details out of it.</p></div></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '14px 16px' }}>
          <div style={{ minWidth: 0 }}><label htmlFor="mr-completed-session" style={{ display: 'block', fontWeight: 800, color: '#29483a', fontSize: 12, marginBottom: 7 }}>Completed session</label><select id="mr-completed-session" className="mr-field" style={{ ...inputStyle, width: '100%', minHeight: 43, boxSizing: 'border-box', borderRadius: 10, background: '#fbfdfb' }} value={feedbackSession || ''} onChange={(e) => { const id = e.target.value; setFeedbackSession(id); const existing = mentorFeedbackMine.find((f) => String(f.sessionId) === String(id)); setFeedbackText(existing?.text || ''); setFeedbackRating(String(existing?.rating || 5)); }}><option value="">Select a completed session</option>{completedSessions.map((s) => <option key={s.id} value={s.id}>{s.menteeName || 'Student'} — {s.date || 'Date unavailable'} — {s.topic || 'Mentorship session'}</option>)}</select></div>
          <div style={{ minWidth: 0 }}><label htmlFor="mr-feedback-rating" style={{ display: 'block', fontWeight: 800, color: '#29483a', fontSize: 12, marginBottom: 7 }}>Session progress rating</label><select id="mr-feedback-rating" className="mr-field" style={{ ...inputStyle, width: '100%', minHeight: 43, boxSizing: 'border-box', borderRadius: 10, background: '#fbfdfb' }} value={feedbackRating || '5'} onChange={(e) => setFeedbackRating(e.target.value)}>{[1,2,3,4,5].map((n) => <option key={n} value={n}>{n} / 5</option>)}</select></div>
        </div>
        <div style={{ marginTop: 14 }}><label htmlFor="mr-feedback-notes" style={{ display: 'block', fontWeight: 800, color: '#29483a', fontSize: 12, marginBottom: 7 }}>Mentor feedback / next steps</label><textarea id="mr-feedback-notes" className="mr-field" rows={4} maxLength={1500} style={{ ...inputStyle, width: '100%', boxSizing: 'border-box', borderRadius: 11, padding: 12, resize: 'vertical', lineHeight: 1.55, background: '#fbfdfb' }} value={feedbackText || ''} onChange={(e) => setFeedbackText(e.target.value)} placeholder="Summarise goal progress, agreed actions and next session plan." /></div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginTop: 13 }}><span style={{ color: '#718278', fontSize: 11 }}>{String(feedbackText || '').length}/1500 characters</span><button type="button" className="mr-action" disabled={saving} style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 10, padding: '11px 17px', fontWeight: 850, transition: 'all .2s ease', opacity: saving ? .65 : 1 }} onClick={saveFeedback}><CheckCircle2 size={16} />{saving ? 'Saving...' : 'Save session feedback'}</button></div>
      </section>

      <section style={{ background: '#fff', border: '1px solid #dce9e1', borderRadius: 17, padding: 'clamp(16px,2.5vw,22px)', boxShadow: '0 6px 20px rgba(13,59,41,.045)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}><div><h3 style={{ color: EMERALD, margin: 0, fontSize: 16 }}>Saved session feedback</h3><p style={{ color: '#6c7e74', margin: '5px 0 0', fontSize: 12 }}>Review the full notes and session context for each saved entry.</p></div><span style={{ borderRadius: 20, background: '#edf5ef', color: EMERALD, padding: '6px 10px', fontSize: 11, fontWeight: 900 }}>{mentorFeedbackMine.length} saved</span></div>
        {mentorFeedbackMine.length === 0 ? <div style={{ textAlign: 'center', border: '1px dashed #cbdcd2', borderRadius: 13, padding: '24px 12px', color: '#6a7c72', fontSize: 13 }}>No saved feedback yet.</div> : <div style={{ display: 'grid', gap: 9 }}>{mentorFeedbackMine.map((f) => { const session = mentorSessions.find((s) => String(s.id) === String(f.sessionId)); const student = myMentees.find((x) => x.email === f.menteeEmail); return <article key={`${f.sessionId}-${f.mentorEmail}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap', border: '1px solid #e1ebe5', borderRadius: 12, padding: '12px 13px', background: '#fcfefc' }}><div style={{ minWidth: 0, flex: '1 1 260px' }}><div style={{ color: EMERALD, fontSize: 13, fontWeight: 850 }}>{student?.fullName || session?.menteeName || 'Student'} <span style={{ color: '#b58b20' }}>· {f.rating}/5</span></div><div style={{ color: '#6a7d72', fontSize: 11, marginTop: 4 }}>{session?.topic || 'Mentorship session'}{session?.date ? ` · ${session.date}` : ''}</div><p style={{ margin: '7px 0 0', color: '#40594d', fontSize: 12, lineHeight: 1.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{String(f.text || '').length > 150 ? `${f.text.slice(0,150)}…` : f.text}</p></div><button type="button" className="mr-action" style={actionButton} onClick={() => setDetail({ item: f, session, student })}><Eye size={15} /> View details</button></article>; })}</div>}
      </section>

      <Heading eyebrow="STUDENT DEVELOPMENT • CLASS OVERVIEW" title="Tarbiyah Reports & Class Progress" subtitle="Explore each mentee’s goal completion, Tarbiyah score, and completed mentorship activity. Export the same report data for record keeping." icon={BookOpen} />

      <section style={{ background: '#fff', border: '1px solid #dce9e1', borderRadius: 17, padding: 'clamp(14px,2.5vw,22px)', boxShadow: '0 6px 20px rgba(13,59,41,.045)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 15 }}><div><h3 style={{ margin: 0, color: EMERALD, fontSize: 16 }}>Student progress directory</h3><p style={{ margin: '5px 0 0', color: '#6c7e74', fontSize: 12 }}>Select View details to inspect the complete student and progress record.</p></div><div className="mr-report-heading-actions" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><button type="button" className="mr-action" style={{ ...actionButton, background: EMERALD, color: '#fff', borderColor: EMERALD }} onClick={exportCsv}><Download size={14} /> Export CSV</button>{ExportBar && <ExportBar only={['xlsx','pdf']} name="tarbiyah-report" title="Tarbiyah Report" headers={reportHeaders} rows={reportExportRows} />}</div></div>
        {reportRows.length === 0 ? <div style={{ textAlign: 'center', border: '1px dashed #cbdcd2', borderRadius: 13, padding: '34px 14px', color: '#6a7c72' }}><BookOpen size={27} style={{ color: '#91aa9b', marginBottom: 8 }} /><div style={{ color: EMERALD, fontWeight: 850, fontSize: 14 }}>No data yet.</div><p style={{ margin: '5px 0 0', fontSize: 12 }}>Student report rows will appear here when mentees are assigned.</p></div> : <div className="mr-report-table-wrap" style={{ width: '100%' }}><table className="mr-report-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 12 }}><thead><tr style={{ background: '#f1f7f3', borderBottom: '2px solid #d8e6dd' }}><th style={{ ...thStyle, color: '#426052', padding: '12px 10px' }}>Student</th><th style={{ ...thStyle, color: '#426052', padding: '12px 10px' }}>Roll No</th><th style={{ ...thStyle, color: '#426052', padding: '12px 10px' }}>Goals Done</th><th style={{ ...thStyle, color: '#426052', padding: '12px 10px' }}>Score</th><th style={{ ...thStyle, color: '#426052', padding: '12px 10px' }}>Sessions Completed</th><th style={{ ...thStyle, color: '#426052', padding: '12px 10px' }}>Action</th></tr></thead><tbody>{reportRows.map((x) => <tr className="mr-report-row" key={x.id || x.email} style={{ borderBottom: '1px solid #e4ede7', transition: 'background .18s ease' }}><td style={{ ...tdStyle, padding: '12px 10px', color: EMERALD, fontWeight: 850 }}>{x.fullName || 'Student'}<div style={{ color: '#75877d', fontWeight: 500, fontSize: 10, marginTop: 3 }}>{x.email}</div></td><td style={{ ...tdStyle, padding: '12px 10px', color: '#496256' }}>{x.rollNo || '—'}</td><td style={{ ...tdStyle, padding: '12px 10px', color: '#496256' }}>{x.st?.done ?? 0} / {x.st?.total ?? 0}</td><td style={{ ...tdStyle, padding: '12px 10px', color: EMERALD, fontWeight: 850 }}>{x.st?.score ?? 0}%</td><td style={{ ...tdStyle, padding: '12px 10px', color: '#496256' }}>{x.st?.attended ?? 0}</td><td style={{ ...tdStyle, padding: '12px 10px' }}><button type="button" className="mr-action" style={actionButton} onClick={() => { const feedback = mentorFeedbackMine.find((f) => String(f.menteeEmail || '').toLowerCase() === String(x.email || '').toLowerCase()); const relatedSession = mentorSessions.find((s) => feedback && String(s.id) === String(feedback.sessionId)) || x.sessions?.[0]; setDetail({ item: feedback || x, session: relatedSession, student: x }); }}><Eye size={14} /> View details</button></td></tr>)}</tbody></table></div>}
      </section>
      <DetailsModal item={detail?.item} session={detail?.session} student={detail?.student} onClose={() => setDetail(null)} />
    </div>
  );
}
