import React, { useEffect, useRef, useState } from 'react';
import { Send, ShieldAlert, Phone, Flag, Mic, MicOff, Volume2, Trash2, Bookmark, BookmarkCheck, X } from 'lucide-react';
import { apiRequest, getAuthToken, API_BASE } from '../../services/api';

const DISCLAIMER_KEY = 'murabbi_psych_disclaimer_accepted';
const CONCERN_CATEGORIES = ['Wellbeing', 'Harassment or bullying', 'Academic pressure', 'AI response concern', 'Safety', 'Other'];

const overlay = { position: 'fixed', inset: 0, background: 'rgba(5,32,42,.55)', zIndex: 60, display: 'grid', placeItems: 'center', padding: 16 };
const dialog = { background: '#fff', borderRadius: 18, maxWidth: 520, width: '100%', padding: 24, boxShadow: '0 24px 60px rgba(5,32,42,.35)', maxHeight: '90vh', overflowY: 'auto', boxSizing: 'border-box' };
const field = { width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 10, border: '1px solid #c4d5cd', fontSize: 14, fontFamily: 'inherit' };
const toolButton = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 11px', borderRadius: 9, border: '1px solid #d5e3dc', background: '#fff', color: '#0b5b50', fontSize: 12, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' };

const speechRecognition = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

export default function MenteeChat(props) {
  const { role, tab, chatMode, setChatMode, messages, setMessages, SENT_STYLE, badge, modeBtnStyle, handleSendMessage, input, setInput, isChatSending } = props;
  const signedIn = role === 'mentee' && Boolean(getAuthToken());
  const active = (role === 'mentee' || role === 'visitor') && tab === 'chat';

  const [accepted, setAccepted] = useState(() => {
    try { return sessionStorage.getItem(DISCLAIMER_KEY) === 'yes'; } catch { return false; }
  });
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [helplines, setHelplines] = useState([]);
  const [retentionDays, setRetentionDays] = useState(180);
  const [historySaved, setHistorySaved] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [chatNotice, setChatNotice] = useState('');
  const [showConcern, setShowConcern] = useState(false);
  const [concern, setConcern] = useState({ category: 'Wellbeing', details: '', urgent: false });
  const [concernBusy, setConcernBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);
  const endRef = useRef(null);

  // Crisis helplines and the retention period come from the system settings.
  useEffect(() => {
    if (!active) return;
    fetch(`${API_BASE}/settings/public`).then((r) => r.json()).then((data) => {
      if (data?.settings) {
        setHelplines(data.settings.helplines || []);
        setRetentionDays(data.settings.chatRetentionDays || 180);
      }
    }).catch(() => {});
  }, [active]);

  // Signed-in students get their saved (encrypted) chat history back.
  useEffect(() => {
    if (!active || !signedIn || historyLoaded || !setMessages) return;
    setHistoryLoaded(true);
    apiRequest('/ai/history').then((data) => {
      const rows = (data.messages || []).map((row) => ({ sender: row.sender, text: row.text, mode: row.agentType, fromHistory: true }));
      setHistorySaved(Boolean(data.saved));
      if (rows.length) {
        setMessages((prev) => {
          const [greeting, ...rest] = prev;
          return [...(greeting ? [greeting] : []), ...rows, ...rest.filter((item) => !item.fromHistory)];
        });
      }
    }).catch(() => {});
  }, [active, signedIn, historyLoaded, setMessages]);

  useEffect(() => {
    if (active) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [active, messages.length, isChatSending]);

  if (!active) return null;

  const psych = chatMode === 'AI_Psychiatrist';
  const crisis = helplines.filter((line) => line.name);

  const choosePsychiatrist = () => {
    if (accepted) setChatMode('AI_Psychiatrist');
    else setShowDisclaimer(true);
  };

  const acceptDisclaimer = () => {
    try { sessionStorage.setItem(DISCLAIMER_KEY, 'yes'); } catch { /* storage unavailable */ }
    setAccepted(true);
    setShowDisclaimer(false);
    setChatMode('AI_Psychiatrist');
  };

  const toggleKeep = async () => {
    try {
      const data = await apiRequest('/ai/history/save', { method: 'PATCH', body: JSON.stringify({ saved: !historySaved }) });
      setHistorySaved(Boolean(data.saved));
      setChatNotice(data.message);
    } catch (error) { setChatNotice(error.message); }
  };

  const deleteHistory = async () => {
    if (!window.confirm('Delete your saved AI chat history? This cannot be undone.')) return;
    try {
      const data = await apiRequest('/ai/history', { method: 'DELETE' });
      setMessages?.((prev) => prev.filter((item) => !item.fromHistory));
      setHistorySaved(false);
      setChatNotice(data.message);
    } catch (error) { setChatNotice(error.message); }
  };

  const submitConcern = async (event) => {
    event.preventDefault();
    if (!signedIn) return;
    setConcernBusy(true);
    try {
      const data = await apiRequest('/risk-alerts/concerns', { method: 'POST', body: JSON.stringify(concern) });
      setChatNotice(data.message);
      setConcern({ category: 'Wellbeing', details: '', urgent: false });
      setShowConcern(false);
    } catch (error) {
      setChatNotice(error.message);
    } finally { setConcernBusy(false); }
  };

  const toggleListening = () => {
    if (!speechRecognition) { setChatNotice('Voice input is not supported in this browser.'); return; }
    if (listening) { recognitionRef.current?.stop(); return; }
    const recognition = new speechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.onresult = (event) => setInput((prev) => `${prev ? `${prev} ` : ''}${event.results[0][0].transcript}`);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const speak = (text) => {
    if (!window.speechSynthesis) { setChatNotice('Read aloud is not supported in this browser.'); return; }
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  };

  return (
    <div className="mx-ai-chat" style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 520, backgroundColor: '#fff', borderRadius: '16px', border: '1px solid #dbe7e1', overflow: 'hidden' }}>
      <div style={{ padding: '14px 20px', backgroundColor: '#f6faf7', borderBottom: '1px solid #dbe7e1', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontWeight: '700', fontSize: '14px', color: '#334155' }}>Select AI Agent Mode:</span>
        <button onClick={() => setChatMode('AI_Mentor')} style={modeBtnStyle(chatMode === 'AI_Mentor', '#0284c7')}>AI Mentor (Academic & Tarbiyah)</button>
        <button onClick={choosePsychiatrist} style={modeBtnStyle(psych, '#b8862b')}>AI Psychiatrist (Confidential Support)</button>
        <span style={{ marginLeft: 'auto', fontSize: '12px', fontWeight: 700, color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' }}>Sentiment analysis: {(() => { const last = [...messages].reverse().find((x) => x.sentLevel); const sx = last ? SENT_STYLE[last.sentLevel] : null; return sx ? <span style={badge(sx.color, sx.bg)}>{sx.label}</span> : <span style={badge('#475569', 'rgba(100,116,139,.15)')}>Listening</span>; })()}</span>
      </div>

      <div style={{ padding: '10px 20px', borderBottom: '1px solid #edf2ef', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" style={toolButton} onClick={() => setShowConcern(true)}><Flag size={14} /> Report a concern</button>
        {signedIn && <button type="button" style={toolButton} onClick={toggleKeep}>{historySaved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />} {historySaved ? 'History kept' : 'Keep my history'}</button>}
        {signedIn && <button type="button" style={toolButton} onClick={deleteHistory}><Trash2 size={14} /> Delete history</button>}
        <span style={{ fontSize: 11, color: '#64766D', marginLeft: 'auto' }}>
          {signedIn
            ? (historySaved ? 'Your chats are encrypted and kept until you delete them.' : `Your chats are encrypted and deleted automatically after ${retentionDays} days.`)
            : 'Guest chats are not saved.'}
        </span>
      </div>

      {psych && (
        <div role="note" style={{ margin: '12px 20px 0', padding: '12px 14px', borderRadius: 12, background: '#fff8ec', border: '1px solid #f1d9a6', color: '#6c5420', fontSize: 12, lineHeight: 1.55 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, marginBottom: 4 }}><ShieldAlert size={15} /> AI support, not a doctor. In an emergency, call for help now:</div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {crisis.map((line) => (
              <span key={line.name} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Phone size={12} /> <b>{line.name}</b>{line.phone ? `: ${line.phone}` : ''}
              </span>
            ))}
          </div>
        </div>
      )}

      {chatNotice && (
        <div role="status" style={{ margin: '12px 20px 0', padding: '9px 12px', borderRadius: 10, background: '#ecfdf5', color: '#047857', fontSize: 12, fontWeight: 700, display: 'flex', justifyContent: 'space-between', gap: 8 }}>
          <span>{chatNotice}</span>
          <button type="button" aria-label="Dismiss" onClick={() => setChatNotice('')} style={{ border: 0, background: 'transparent', cursor: 'pointer', color: 'inherit' }}><X size={14} /></button>
        </div>
      )}

      <div style={{ flex: 1, padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {messages.map((m, idx) => (
          <div key={idx} style={{
            alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
            backgroundColor: m.sender === 'user' ? '#0b6b5c' : m.kind === 'support' ? '#fff4e5' : '#eef4f0',
            color: m.sender === 'user' ? '#fff' : '#0a2a33',
            padding: '14px 20px', borderRadius: '16px', maxWidth: '70%', fontSize: '14px', lineHeight: '1.5', whiteSpace: 'pre-wrap'
          }}>
            {m.text}
            {m.sender === 'user' && m.sentiment && <div style={{ marginTop: '6px', fontSize: '11px', fontWeight: 700, opacity: .85 }}>Mood: {m.sentiment}</div>}
            {m.kind === 'fallback' && <div style={{ marginTop: 6, fontSize: 11, color: '#8a6a1f', fontWeight: 700 }}>Built-in reply: the AI service is unavailable right now.</div>}
            {m.sender === 'ai' && m.text && (
              <button type="button" onClick={() => speak(m.text)} aria-label="Read this reply aloud" style={{ display: 'block', marginTop: 6, border: 0, background: 'transparent', color: '#0b6b5c', cursor: 'pointer', padding: 0, fontSize: 11, fontWeight: 800 }}>
                <Volume2 size={12} style={{ verticalAlign: 'middle' }} /> Listen
              </button>
            )}
          </div>
        ))}
        {isChatSending && (
          <div aria-live="polite" style={{ alignSelf: 'flex-start', background: '#eef4f0', color: '#52665F', padding: '10px 16px', borderRadius: 16, fontSize: 13 }}>
            <span className="mx-typing">{psych ? 'AI Psychiatrist' : 'AI Mentor'} is typing</span>
            <style>{`.mx-typing::after{content:'';animation:mxdots 1.2s steps(4,end) infinite}@keyframes mxdots{0%{content:''}25%{content:'.'}50%{content:'..'}75%{content:'...'}}`}</style>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleSendMessage} style={{ padding: '16px', borderTop: '1px solid #dbe7e1', display: 'flex', gap: '10px' }}>
        <input type="text" value={input} onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask ${psych ? 'AI Psychiatrist' : 'AI Mentor'} in English, Urdu or Roman Urdu...`}
          style={{ flex: 1, minWidth: 0, padding: '12px 16px', borderRadius: '10px', border: '1px solid #c4d5cd', outline: 'none', fontSize: '14px' }} />
        <button type="button" onClick={toggleListening} aria-label={listening ? 'Stop voice input' : 'Speak your message'} title="Voice input" style={{ ...toolButton, padding: 0, width: 48, minHeight: 46, justifyContent: 'center', borderRadius: 10, background: listening ? '#fee2e2' : '#fff' }}>
          {listening ? <MicOff size={16} /> : <Mic size={16} />}
        </button>
        <button type="submit" disabled={isChatSending} style={{ padding: '12px 24px', backgroundColor: '#0b6b5c', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: '700', cursor: isChatSending ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Send size={16} /> Send
        </button>
      </form>

      {showDisclaimer && (
        <div style={overlay} role="dialog" aria-modal="true" aria-labelledby="psych-disclaimer-title">
          <div style={dialog}>
            <h2 id="psych-disclaimer-title" style={{ marginTop: 0, color: '#0a2a33', fontSize: 20 }}>Before you talk to the AI Psychiatrist</h2>
            <ul style={{ paddingLeft: 18, color: '#36554B', fontSize: 14, lineHeight: 1.6 }}>
              <li>This is an AI support assistant. It is not a doctor, psychiatrist or therapist and cannot diagnose or prescribe.</li>
              <li>If you are in danger or thinking about harming yourself, contact emergency help now.</li>
              <li>If you are signed in, signs of stress or crisis in your messages may alert your mentor so they can check in. Your messages are not shown to them.</li>
              <li>Your chats are encrypted. They are deleted automatically after {retentionDays} days unless you choose to keep them.</li>
            </ul>
            {crisis.length > 0 && (
              <div style={{ background: '#fff8ec', border: '1px solid #f1d9a6', borderRadius: 12, padding: 12, fontSize: 13, color: '#6c5420', marginBottom: 14 }}>
                {crisis.map((line) => <div key={line.name}><b>{line.name}</b>{line.phone ? `: ${line.phone}` : ''}{line.note ? ` (${line.note})` : ''}</div>)}
              </div>
            )}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setShowDisclaimer(false)} style={{ ...toolButton, padding: '10px 16px' }}>Not now</button>
              <button type="button" onClick={acceptDisclaimer} style={{ ...toolButton, padding: '10px 16px', background: '#0b6b5c', color: '#fff', borderColor: '#0b6b5c' }}>I understand, continue</button>
            </div>
          </div>
        </div>
      )}

      {showConcern && (
        <div style={overlay} role="dialog" aria-modal="true" aria-labelledby="concern-title">
          <form style={dialog} onSubmit={submitConcern}>
            <h2 id="concern-title" style={{ marginTop: 0, color: '#0a2a33', fontSize: 20 }}>Report a concern</h2>
            <p style={{ color: '#52665F', fontSize: 13, marginTop: 0 }}>Your mentor and the administrators will see this report. Use it for anything that worries you, including an AI reply that felt wrong.</p>
            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 700, color: '#36554B', marginBottom: 12 }}>Category
              <select style={field} value={concern.category} onChange={(e) => setConcern((c) => ({ ...c, category: e.target.value }))}>
                {CONCERN_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 700, color: '#36554B', marginBottom: 12 }}>What happened?
              <textarea required minLength={5} maxLength={1500} rows={4} style={field} value={concern.details} onChange={(e) => setConcern((c) => ({ ...c, details: e.target.value }))} />
            </label>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: '#36554B', marginBottom: 16 }}>
              <input type="checkbox" checked={concern.urgent} onChange={(e) => setConcern((c) => ({ ...c, urgent: e.target.checked }))} /> This is urgent
            </label>
            {!signedIn && <p style={{ color: '#b91c1c', fontSize: 13 }}>Please sign in as a student to send a report.</p>}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setShowConcern(false)} style={{ ...toolButton, padding: '10px 16px' }}>Cancel</button>
              <button type="submit" disabled={concernBusy || !signedIn} style={{ ...toolButton, padding: '10px 16px', background: '#0b6b5c', color: '#fff', borderColor: '#0b6b5c' }}>{concernBusy ? 'Sending…' : 'Send report'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
