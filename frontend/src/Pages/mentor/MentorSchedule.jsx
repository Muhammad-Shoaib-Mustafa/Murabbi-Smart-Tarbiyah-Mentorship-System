import React from 'react';
import { Calendar, Clock, ClipboardList } from 'lucide-react';

export default function MentorSchedule(props) {
  const {
    role,
    tab,
    cardStyle,
    mentorSessions,
    viewDate,
    setSelDate,
    weeksFromNow,
    MonthCalendar,
    daySessions,
    sessionRow,
    WeekSchedule,
    weekStart,
    setWeekOffset,
    mentorCell,
    WEEK_LEGEND,
    fmtDate,
  } = props;

  const panelStyle = {
    ...cardStyle,
    minWidth: 0,
    overflow: 'hidden',
    padding: '20px',
  };

  const headingCardStyle = {
    background: '#0d3b29',
    border: '1px solid rgba(243,198,63,.30)',
    borderLeft: '4px solid #f3c63f',
    borderRadius: '14px',
    padding: '17px 20px',
    marginBottom: '18px',
    boxShadow: '0 6px 18px rgba(13,59,41,.12)',
  };

  const eyebrowStyle = {
    color: '#f3c63f',
    fontSize: '10px',
    fontWeight: 900,
    letterSpacing: '1.5px',
    textTransform: 'uppercase',
    margin: '0 0 6px',
  };

  const titleStyle = {
    color: '#ffffff',
    fontSize: '18px',
    fontWeight: 800,
    lineHeight: 1.3,
    margin: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '9px',
  };

  const subtitleStyle = {
    color: '#e2ece6',
    fontSize: '12px',
    lineHeight: 1.5,
    margin: '7px 0 0',
  };

  const renderHeading = (eyebrow, title, subtitle, Icon) => (
    <div style={headingCardStyle}>
      <div style={eyebrowStyle}>{eyebrow}</div>
      <h3 style={titleStyle}>
        {Icon && <Icon size={19} color="#f3c63f" />}
        <span style={{ color: '#ffffff' }}>{title}</span>
      </h3>
      {subtitle && <p style={subtitleStyle}>{subtitle}</p>}
    </div>
  );

  return (
    <>
      <style>{`
        @keyframes mentorScheduleFadeIn {
          from { opacity: 0; transform: translateY(9px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .mentor-schedule-page {
          display: flex;
          flex-direction: column;
          gap: 22px;
          min-width: 0;
          animation: mentorScheduleFadeIn .35s ease both;
        }

        .mentor-schedule-top-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          gap: 22px;
          align-items: stretch;
        }

        .mentor-schedule-panel {
          min-width: 0;
          transition: box-shadow .2s ease, transform .2s ease;
        }

        .mentor-schedule-panel:hover {
          box-shadow: 0 10px 25px rgba(13,59,41,.09);
        }

        .mentor-schedule-content { min-width: 0; }

        .mentor-session-room-trigger {
          box-shadow: 0 3px 9px rgba(13,59,41,.12);
          white-space: nowrap;
        }

        .mentor-session-room-trigger:hover {
          transform: translateY(-2px);
          box-shadow: 0 7px 16px rgba(13,59,41,.2);
          background: #14543c !important;
        }

        .mentor-session-room-trigger:active { transform: scale(.97); }

        .mentor-schedule-requests {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-top: 4px;
        }

        .mentor-schedule-empty {
          color: #64748b;
          font-size: 14px;
          margin: 0;
          padding: 15px 4px;
        }

        @media (max-width: 850px) {
          .mentor-schedule-top-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }

        @media (max-width: 560px) {
          .mentor-schedule-page { gap: 16px; }
          .mentor-schedule-panel { padding: 14px !important; }
        }

        @media (prefers-reduced-motion: reduce) {
          .mentor-schedule-page { animation: none; }
          .mentor-schedule-panel { transition: none; }
        }
      `}</style>

      {role === 'mentor' && tab === 'schedule' && (
        <div className="mentor-schedule-page">
          <div className="mentor-schedule-top-grid">
            <section className="mentor-schedule-panel" style={panelStyle}>
              {renderHeading(
                'MENTORSHIP PLANNER • CALENDAR',
                'Upcoming Mentorship Schedule',
                'Explore your monthly calendar and select a day to review scheduled mentorship sessions.',
                Calendar
              )}
              <div className="mentor-schedule-content">
                <MonthCalendar
                  sessions={mentorSessions}
                  selected={viewDate}
                  onSelect={(d) => {
                    setSelDate(d);
                    setWeekOffset(weeksFromNow(d));
                  }}
                />
              </div>
            </section>

            <section className="mentor-schedule-panel" style={panelStyle}>
              {renderHeading(
                'SELECTED DATE • SESSION OVERVIEW',
                fmtDate(viewDate),
                'Review the mentorship sessions and activities scheduled for this selected date.',
                Clock
              )}
              <div className="mentor-schedule-content mentor-schedule-requests">
                {daySessions.length === 0 && (
                  <p className="mentor-schedule-empty">No sessions on this day.</p>
                )}
                {daySessions.map((s) => sessionRow(s, true))}
              </div>
            </section>
          </div>

          <section className="mentor-schedule-panel" style={panelStyle}>
            {renderHeading(
              'WEEKLY PLANNER • TIME SLOTS',
              'Weekly Schedule (Mon – Fri)',
              'View your weekly availability, pending requests, confirmed sessions and booked time slots.',
              Calendar
            )}
            <div className="mentor-schedule-content">
              <WeekSchedule
                weekStart={weekStart}
                onPrev={() => setWeekOffset((w) => w - 1)}
                onNext={() => setWeekOffset((w) => w + 1)}
                onToday={() => setWeekOffset(0)}
                getCell={mentorCell}
              />
              <div style={{ marginTop: '16px' }}>{WEEK_LEGEND}</div>
            </div>
          </section>

          <section className="mentor-schedule-panel" style={panelStyle}>
            {renderHeading(
              'MENTORSHIP MANAGEMENT • REQUESTS',
              `All Session Requests (${mentorSessions.length})`,
              'Review student requests, session details, saved notes and available session actions.',
              ClipboardList
            )}
            <div className="mentor-schedule-content mentor-schedule-requests">
              {mentorSessions.length === 0 && (
                <p className="mentor-schedule-empty">No session requests yet.</p>
              )}
              {mentorSessions.map((s) => sessionRow(s, true))}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
