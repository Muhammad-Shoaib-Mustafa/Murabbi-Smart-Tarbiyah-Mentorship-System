import { Send } from 'lucide-react';

export default function MenteeChat(props) {
  const { role, tab, chatMode, setChatMode, messages, SENT_STYLE, badge, modeBtnStyle, handleSendMessage, input, setInput } = props;
  return (
    <>
          {(role === 'mentee' || role === 'visitor') && tab === 'chat' && (
            <div className="mx-ai-chat" style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: '#fff', borderRadius: '16px', border: '1px solid #dbe7e1', overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', backgroundColor: '#f6faf7', borderBottom: '1px solid #dbe7e1', display: 'flex', gap: '15px', alignItems: 'center' }}>
                <span style={{ fontWeight: '700', fontSize: '14px', color: '#334155' }}>Select AI Agent Mode:</span>
                <button onClick={() => setChatMode('AI_Mentor')} style={modeBtnStyle(chatMode === 'AI_Mentor', '#0284c7')}>AI Mentor (Academic & Tarbiyah)</button>
                <button onClick={() => setChatMode('AI_Psychiatrist')} style={modeBtnStyle(chatMode === 'AI_Psychiatrist', '#b8862b')}>AI Psychiatrist (Confidential Support)</button>
                <span style={{ marginLeft: 'auto', fontSize: '12px', fontWeight: 700, color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' }}>Sentiment analysis: {(() => { const last = [...messages].reverse().find((x) => x.sentLevel); const sx = last ? SENT_STYLE[last.sentLevel] : null; return sx ? <span style={badge(sx.color, sx.bg)}>{sx.label}</span> : <span style={badge('#475569', 'rgba(100,116,139,.15)')}>Listening</span>; })()}</span>
              </div>
              <div style={{ flex: 1, padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {messages.map((m, idx) => (
                  <div key={idx} style={{
                    alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                    backgroundColor: m.sender === 'user' ? '#0b6b5c' : '#eef4f0',
                    color: m.sender === 'user' ? '#fff' : '#0a2a33',
                    padding: '14px 20px', borderRadius: '16px', maxWidth: '65%', fontSize: '14px', lineHeight: '1.5'
                  }}>{m.text}{m.sender === 'user' && m.sentiment && <div style={{ marginTop: '6px', fontSize: '11px', fontWeight: 700, opacity: .85 }}>Mood: {m.sentiment}</div>}</div>
                ))}
              </div>
              <form onSubmit={handleSendMessage} style={{ padding: '16px', borderTop: '1px solid #dbe7e1', display: 'flex', gap: '12px' }}>
                <input type="text" value={input} onChange={(e) => setInput(e.target.value)}
                  placeholder={`Ask ${chatMode === 'AI_Mentor' ? 'AI Mentor' : 'AI Psychiatrist'}...`}
                  style={{ flex: 1, padding: '12px 16px', borderRadius: '10px', border: '1px solid #c4d5cd', outline: 'none', fontSize: '14px' }} />
                <button type="submit" style={{ padding: '12px 28px', backgroundColor: '#0b6b5c', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Send size={16} /> Send
                </button>
              </form>
            </div>
          )}

    </>
  );
}
