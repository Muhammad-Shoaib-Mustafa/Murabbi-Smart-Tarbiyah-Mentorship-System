import { Award, CheckSquare, Clock, Users, User, Sparkles, Calendar } from 'lucide-react';

export default function Menteeprofile(props) {
  const { role, tab, u, displayName, displayEmail, my, Avatar, setActiveTab, metricCardStyle, metricLabelStyle, metricValueStyle, cardStyle, cardTitleStyle, btnGhost, btnSmall, btnPrimary, inputStyle, infoRowStyle, editing, setEditSem, setEditGpa, setEditing, saveProfile, editSem, editGpa, SEMESTERS, myMentor, mentorsList, pickMentor, setPickMentor, matchMentors, students, systemSettings, assignMentor, setNotice } = props;
  return (
    <div className="mentee-profile-root">
          {role === 'mentee' && tab === 'profile' && (
            <div className="mentee-profile-page" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div style={{ background: 'linear-gradient(135deg, #05202a 0%, #0a4f4a 100%)', color: '#fff', padding: '28px', borderRadius: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                  <Avatar src={u.avatar} name={displayName} size={72} />
                  <div>
                  <span style={{ background: 'rgba(255,255,255,0.15)', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>STUDENT PROFILE</span>


<h1
  style={{
    margin: '10px 0 6px',
    fontSize: '30px',
    fontWeight: '800',
    color: '#A7F3C5',
    letterSpacing: '0.5px',
    textShadow: '0 2px 12px rgba(52, 211, 153, 0.22)'
  }}
>
  {displayName}
</h1>

                  <p style={{ margin: 0, color: '#bfe3d3', fontSize: '14px' }}>{[u.rollNo, u.department, u.semester].filter(Boolean).join(' | ') || '—'}</p>
                  </div>
                </div>
                <div style={{ textAlign: 'right', background: 'rgba(255,255,255,0.1)', padding: '16px 24px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.15)' }}>
                  <div style={{ fontSize: '12px', color: '#8fd6bf', fontWeight: '600' }}>TARBIYAH PROGRESS SCORE</div>
                  <div style={{ fontSize: '32px', fontWeight: '800', color: '#34d399' }}>{my.score}%</div>
                </div>
              </div>

              <div className="mentee-profile-metrics" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '18px' }}>
                <div style={metricCardStyle}>
                  <Award color="#0d8873" size={24} />
                  <div><div style={metricLabelStyle}>Current GPA</div><div style={metricValueStyle}>{u.gpa || '—'}</div></div>
                </div>
                <div style={metricCardStyle}>
                  <CheckSquare color="#10b981" size={24} />
                  <div><div style={metricLabelStyle}>Completed Goals</div><div style={metricValueStyle}>{my.done}</div></div>
                </div>
                <div style={metricCardStyle}>
                  <Clock color="#f59e0b" size={24} />
                  <div><div style={metricLabelStyle}>Pending Goals</div><div style={metricValueStyle}>{my.pending}</div></div>
                </div>
                <div style={metricCardStyle}>
                  <Users color="#c9993a" size={24} />
                  <div><div style={metricLabelStyle}>Mentorship Sessions</div><div style={metricValueStyle}>{my.attended} Attended</div></div>
                </div>
              </div>

              <div className="mentee-profile-columns" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                <div style={cardStyle}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={cardTitleStyle}><User size={18} color="#0b6b5c" /> Academic Information</h3>
                    {!editing
                      ? <button style={btnGhost} onClick={() => { setEditSem(u.semester || ''); setEditGpa(u.gpa || ''); setEditing(true); }}>Edit</button>
                      : <div style={{ display: 'flex', gap: '8px' }}><button style={btnSmall('#10b981')} onClick={saveProfile}>Save</button><button style={btnGhost} onClick={() => setEditing(false)}>Cancel</button></div>}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
                    <div style={infoRowStyle}><span>Full Name:</span> <b>{displayName}</b></div>
                    <div style={infoRowStyle}><span>Student / SAP ID:</span> <b>{u.rollNo || 'Not provided'}</b></div>
                    <div style={infoRowStyle}><span>Department:</span> <b>{u.department || '—'}</b></div>
                    <div style={infoRowStyle}><span>Semester:</span>
                      {editing ? (
                        <select style={{ ...inputStyle, width: '170px', padding: '6px 10px' }} value={editSem} onChange={(e) => setEditSem(e.target.value)}>
                          <option value="">Select</option>
                          {SEMESTERS.map((x) => <option key={x} value={x}>{x}</option>)}
                        </select>
                      ) : <b>{u.semester || '—'}</b>}
                    </div>
                    <div style={infoRowStyle}><span>GPA:</span>
                      {editing ? <input style={{ ...inputStyle, width: '170px', padding: '6px 10px' }} placeholder="e.g. 3.42" value={editGpa} onChange={(e) => setEditGpa(e.target.value)} /> : <b>{u.gpa || '—'}</b>}
                    </div>
                    <div style={infoRowStyle}><span>Email:</span> <b>{displayEmail}</b></div>
                  </div>
                </div>

                <div style={cardStyle}>
                  <h3 style={cardTitleStyle}><Sparkles size={18} color="#0b6b5c" /> Assigned Faculty Mentor</h3>
                  <div style={{ marginTop: '16px', padding: '16px', backgroundColor: '#f6faf7', borderRadius: '12px', border: '1px solid #dbe7e1' }}>
                    {myMentor ? (<>
                      <h4 style={{ margin: '0 0 4px', fontSize: '18px', color: '#0a2a33' }}>{myMentor.fullName}</h4>
                      <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#64748b' }}>{myMentor.department || 'Faculty Mentor'}</p>
                      <div style={infoRowStyle}><span>Contact Email:</span> <a href={`mailto:${myMentor.email}`} style={{color:'#0b6b5c',fontWeight:700}}>{myMentor.email}</a></div>
                      {myMentor.phone && <div style={infoRowStyle}><span>Phone:</span> <a href={`tel:${myMentor.phone}`} style={{color:'#0b6b5c'}}>{myMentor.phone}</a></div>}
                      {myMentor.linkedin && <div style={infoRowStyle}><span>LinkedIn:</span> <a href={myMentor.linkedin} target="_blank" rel="noreferrer" style={{color:'#0b6b5c'}}>Open profile</a></div>}
                      {myMentor.github && <div style={infoRowStyle}><span>GitHub:</span> <a href={myMentor.github} target="_blank" rel="noreferrer" style={{color:'#0b6b5c'}}>Open profile</a></div>}
                      {myMentor.website && <div style={infoRowStyle}><span>Website:</span> <a href={myMentor.website} target="_blank" rel="noreferrer" style={{color:'#0b6b5c'}}>Open website</a></div>}
                      {myMentor.officeHours && <div style={infoRowStyle}><span>Office hours:</span> <b>{myMentor.officeHours}</b></div>}
                      {myMentor.bio && <p style={{fontSize:'12px',lineHeight:1.6,color:'#475569',margin:'12px 0 0'}}>{myMentor.bio}</p>}
                      <button style={{ ...btnPrimary, width: '100%', marginTop: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }} onClick={() => setActiveTab('sessions')}>
                        <Calendar size={16} /> Book Mentorship Session
                      </button>
                    </>) : (<>
                      <h4 style={{ margin: '0 0 4px', fontSize: '18px', color: '#0a2a33' }}>Not assigned yet</h4>
                      {mentorsList.length === 0
                        ? <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>No mentors have registered yet. Ask a mentor to create an account, or contact your admin.</p>
                        : (<>
                          <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#64748b' }}>Choose your mentor to start booking sessions.</p>
                          <select style={inputStyle} value={pickMentor} onChange={(e) => setPickMentor(e.target.value)}>
                            <option value="">Select a mentor</option>
                            {(() => { const ms = matchMentors(u, mentorsList, students, systemSettings.maxMentees); const sc = {}; ms.forEach((x) => { sc[x.mentor.email] = x.score; }); return [...mentorsList].sort((a, b) => (sc[b.email] ?? -1) - (sc[a.email] ?? -1)).map((m, i) => <option key={m.id} value={m.email}>{i === 0 && sc[m.email] !== undefined ? '★ ' : ''}{m.fullName}{m.department ? ` (${m.department})` : ''}{sc[m.email] !== undefined ? ` · ${sc[m.email]}% match` : ' · full'}</option>); })()}
                          </select>
                          <button style={{ ...btnPrimary, width: '100%', marginTop: '12px' }} onClick={() => pickMentor ? assignMentor(u.email, pickMentor) : setNotice({ type: 'error', text: 'Please select a mentor first.' })}>Assign Mentor</button>
                        </>)}
                    </>)}
                  </div>
                </div>
              </div>
            </div>
          )}
    </div>
  );
}
