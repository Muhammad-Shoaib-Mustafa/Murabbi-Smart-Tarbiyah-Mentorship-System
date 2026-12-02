import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle, ArrowUpRight, RefreshCw, ShieldAlert, Activity } from 'lucide-react';
import { apiRequest } from '../../services/api';

const SOURCE_LABELS = {
  chat: 'AI chat sentiment',
  inactivity: 'No goal or session activity',
  login: 'Not signing in',
  attendance: 'Missed sessions',
  concern: 'Reported by student',
  manual: 'Added by staff',
};

const SEVERITY_STYLE = {
  High: { color: '#b91c1c', background: 'rgba(239,68,68,.13)' },
  Medium: { color: '#b45309', background: 'rgba(245,158,11,.15)' },
  Low: { color: '#047857', background: 'rgba(16,185,129,.14)' },
};

const TREND_STYLE = {
  Declining: '#b91c1c',
  Stable: '#52665F',
  Positive: '#047857',
  'No chats': '#819088',
};

const card = { background: '#fff', border: '1px solid #dbe7e1', borderRadius: 18, padding: 22, marginBottom: 20 };
const input = { padding: '10px 12px', border: '1px solid #cfe0d8', borderRadius: 10, fontSize: 13, fontFamily: 'inherit', background: '#fff', minWidth: 0 };
const pill = (style) => ({ display: 'inline-block', padding: '3px 9px', borderRadius: 999, fontSize: 11, fontWeight: 800, ...style });
const button = (color, ghost = false) => ({
  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 11px', borderRadius: 9, fontSize: 12, fontWeight: 800,
  cursor: 'pointer', fontFamily: 'inherit', border: `1px solid ${color}`, background: ghost ? '#fff' : color, color: ghost ? color : '#fff',
});

/**
 * Risk alerts for mentors (their mentees) and administrators (all students).
 * Mentors can acknowledge with a follow-up note or escalate to administrators.
 */
export default function RiskAlerts({ role }) {
  const [signals, setSignals] = useState([]);
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('all');
  const [source, setSource] = useState('all');
  const [status, setStatus] = useState('open');
  const [days, setDays] = useState(30);
  const [notes, setNotes] = useState({});
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [alerts, moods] = await Promise.all([
        apiRequest(`/risk-alerts?days=${days}`),
        apiRequest(`/risk-alerts/summary?days=${days}`),
      ]);
      setSignals(alerts.signals || []);
      setSummary(moods.summary || []);
      setNotice(null);
    } catch (error) {
      setNotice({ type: 'error', text: error.message || 'Unable to load risk alerts.' });
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => { load(); }, [load]);

  const act = async (signal, action) => {
    setBusyId(signal.id);
    try {
      const result = await apiRequest(`/risk-alerts/${signal.id}/${action}`, {
        method: 'PATCH',
        body: JSON.stringify({ note: notes[signal.id] ?? signal.followUpNote ?? '' }),
      });
      setSignals((prev) => prev.map((item) => (item.id === signal.id ? result.signal : item)));
      setNotice({ type: 'success', text: result.message });
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    } finally {
      setBusyId('');
    }
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return signals.filter((signal) => {
      if (term && !`${signal.studentName} ${signal.studentEmail} ${signal.studentDepartment}`.toLowerCase().includes(term)) return false;
      if (severity !== 'all' && signal.severity !== severity) return false;
      if (source !== 'all' && signal.source !== source) return false;
      if (status === 'open' && signal.acknowledged) return false;
      if (status === 'acknowledged' && !signal.acknowledged) return false;
      if (status === 'escalated' && !signal.escalated) return false;
      return true;
    });
  }, [signals, search, severity, source, status]);

  const counts = {
    open: signals.filter((signal) => !signal.acknowledged).length,
    high: signals.filter((signal) => signal.severity === 'High' && !signal.acknowledged).length,
    escalated: signals.filter((signal) => signal.escalated && !signal.acknowledged).length,
    concerns: signals.filter((signal) => signal.source === 'concern').length,
  };

  return (
    <div style={{ maxWidth: 1180 }}>
      <section style={{ ...card, background: 'linear-gradient(135deg,#05202a,#0b4a44)', color: '#fff', border: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: '.12em', fontWeight: 800, color: '#e6c06e' }}>STUDENT CARE · RISK ALERTS</div>
            <h2 style={{ margin: '8px 0 6px', fontSize: 24, color: '#fff' }}>{role === 'admin' ? 'Institution risk alerts' : 'Risk alerts for your mentees'}</h2>
            <p style={{ margin: 0, color: '#cfe4dc', fontSize: 13, maxWidth: 640, lineHeight: 1.55 }}>
              Alerts come from AI chat sentiment, inactivity, missed sessions and concerns students report. They guide attention and do not replace professional judgement. Chat text is never shown here.
            </p>
          </div>
          <button type="button" onClick={load} style={button('#e6c06e', true)}><RefreshCw size={14} /> Refresh</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12, marginTop: 18 }}>
          {[['Open alerts', counts.open], ['High severity', counts.high], ['Escalated', counts.escalated], ['Reported concerns', counts.concerns]].map(([label, value]) => (
            <div key={label} style={{ background: 'rgba(255,255,255,.08)', borderRadius: 12, padding: '12px 14px' }}>
              <div style={{ fontSize: 24, fontWeight: 850 }}>{value}</div>
              <div style={{ fontSize: 12, color: '#cfe4dc' }}>{label}</div>
            </div>
          ))}
        </div>
      </section>

      {notice && (
        <div role="status" style={{ marginBottom: 16, padding: '11px 14px', borderRadius: 10, fontSize: 13, fontWeight: 700, background: notice.type === 'error' ? '#fef2f2' : '#ecfdf5', color: notice.type === 'error' ? '#b91c1c' : '#047857' }}>{notice.text}</div>
      )}

      <section style={card}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <ShieldAlert size={18} color="#0b6b5c" />
          <h3 style={{ margin: 0, color: '#0a2a33', fontSize: 17 }}>Alerts</h3>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 10, marginBottom: 16 }}>
          <input aria-label="Search students" style={input} placeholder="Search name, email or department" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select aria-label="Severity" style={input} value={severity} onChange={(e) => setSeverity(e.target.value)}>
            <option value="all">All severities</option><option value="High">High</option><option value="Medium">Medium</option>
          </select>
          <select aria-label="Source" style={input} value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="all">All sources</option>
            {Object.entries(SOURCE_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <select aria-label="Status" style={input} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="open">Open</option><option value="acknowledged">Acknowledged</option><option value="escalated">Escalated</option><option value="all">All statuses</option>
          </select>
          <select aria-label="Time window" style={input} value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
          </select>
        </div>

        {loading ? <p style={{ color: '#64766D' }}>Loading alerts…</p> : filtered.length === 0 ? (
          <div style={{ padding: '26px 12px', textAlign: 'center', color: '#64766D' }}>
            <CheckCircle size={26} color="#047857" style={{ marginBottom: 6 }} />
            <div style={{ fontWeight: 700, color: '#36554B' }}>No alerts match these filters.</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {filtered.map((signal) => (
              <article key={signal.id} style={{ border: '1px solid #e3ebe6', borderRadius: 14, padding: 16, background: signal.acknowledged ? '#fafcfb' : '#fff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <span style={{ width: 34, height: 34, borderRadius: 10, display: 'grid', placeItems: 'center', ...SEVERITY_STYLE[signal.severity] }}><AlertTriangle size={17} /></span>
                    <div>
                      <b style={{ color: '#0a2a33' }}>{signal.studentName || 'Student'}</b>
                      <div style={{ fontSize: 12, color: '#64766D', marginTop: 2 }}>{signal.studentEmail}{signal.studentDepartment ? ` · ${signal.studentDepartment}` : ''}</div>
                      <div style={{ fontSize: 13, color: '#243b36', marginTop: 8 }}>{SOURCE_LABELS[signal.source] || signal.source}{signal.reason ? `: ${signal.reason}` : ''}</div>
                      {signal.details && <div style={{ fontSize: 13, color: '#36554B', marginTop: 6, padding: '8px 10px', background: '#f4f8f6', borderRadius: 8 }}>“{signal.details}”</div>}
                      <div style={{ fontSize: 11, color: '#819088', marginTop: 6 }}>{new Date(signal.at).toLocaleString()}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                    <span style={pill(SEVERITY_STYLE[signal.severity])}>{signal.severity}</span>
                    {signal.escalated && <span style={pill({ color: '#6d28d9', background: 'rgba(139,92,246,.13)' })}>Escalated</span>}
                    <span style={pill(signal.acknowledged ? { color: '#047857', background: '#dcfce7' } : { color: '#0369a1', background: '#e0f2fe' })}>{signal.acknowledged ? 'Acknowledged' : 'Open'}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    aria-label="Follow-up note"
                    style={{ ...input, flex: '1 1 260px' }}
                    placeholder="Follow-up note (for example, met the student on Monday)"
                    value={notes[signal.id] ?? signal.followUpNote ?? ''}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [signal.id]: e.target.value }))}
                  />
                  <button type="button" disabled={busyId === signal.id} onClick={() => act(signal, 'acknowledge')} style={button('#0b6b5c')}><CheckCircle size={14} /> {signal.acknowledged ? 'Save note' : 'Acknowledge'}</button>
                  {role === 'mentor' && !signal.escalated && (
                    <button type="button" disabled={busyId === signal.id} onClick={() => act(signal, 'escalate')} style={button('#b91c1c', true)}><ArrowUpRight size={14} /> Escalate to admin</button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section style={card}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <Activity size={18} color="#0b6b5c" />
          <h3 style={{ margin: 0, color: '#0a2a33', fontSize: 17 }}>Student sentiment summary</h3>
        </div>
        <p style={{ margin: '0 0 14px', color: '#64766D', fontSize: 13 }}>Counts of the mood detected in each student's AI chat messages over the selected period. Message text is not stored with these counts.</p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 720 }}>
            <thead>
              <tr style={{ background: '#005e84', color: '#fff', textAlign: 'left' }}>
                {['Student', 'Department', 'Chats', 'Positive', 'Neutral', 'Stress', 'Distress', 'Trend', 'Open alerts', 'Risk', 'Last sign-in'].map((head) => <th key={head} style={{ padding: '10px 12px', fontWeight: 700 }}>{head}</th>)}
              </tr>
            </thead>
            <tbody>
              {summary.length === 0 ? <tr><td colSpan={11} style={{ padding: 16, color: '#64766D' }}>No students to show.</td></tr> : summary
                .filter((row) => !search.trim() || `${row.studentName} ${row.studentEmail} ${row.department}`.toLowerCase().includes(search.trim().toLowerCase()))
                .map((row) => (
                  <tr key={row.studentId} style={{ borderBottom: '1px solid #eef4f0' }}>
                    <td style={{ padding: '10px 12px' }}><b style={{ color: '#0a2a33' }}>{row.studentName}</b><div style={{ fontSize: 11, color: '#64766D' }}>{row.studentEmail}</div></td>
                    <td style={{ padding: '10px 12px', color: '#52665F' }}>{row.department || 'Not set'}</td>
                    <td style={{ padding: '10px 12px' }}>{row.messages}</td>
                    <td style={{ padding: '10px 12px' }}>{row.positive}</td>
                    <td style={{ padding: '10px 12px' }}>{row.neutral}</td>
                    <td style={{ padding: '10px 12px' }}>{row.stress}</td>
                    <td style={{ padding: '10px 12px' }}>{row.distress}</td>
                    <td style={{ padding: '10px 12px', fontWeight: 700, color: TREND_STYLE[row.trend] }}>{row.trend}</td>
                    <td style={{ padding: '10px 12px' }}>{row.openAlerts}</td>
                    <td style={{ padding: '10px 12px' }}><span style={pill(SEVERITY_STYLE[row.riskLevel])}>{row.riskLevel}</span></td>
                    <td style={{ padding: '10px 12px', color: '#52665F' }}>{row.lastLoginAt ? new Date(row.lastLoginAt).toLocaleDateString() : 'Never'}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
