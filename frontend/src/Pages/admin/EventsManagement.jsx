import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  CalendarDays,
  MapPin,
  Users,
  Pencil,
  Archive,
  Plus,
  Clock3,
  CalendarClock,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

const EMPTY_FORM = {
  title: '',
  category: 'Volunteering',
  date: '',
  startTime: '',
  endTime: '',
  venue: '',
  capacity: '30',
  description: '',
};

const categories = [
  'Social welfare',
  'Volunteering',
  'Leadership',
];

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  minHeight: 44,
  padding: '10px 12px',
  border: '1px solid #d7e3dd',
  borderRadius: 10,
  background: '#fff',
  color: '#173b30',
  font: 'inherit',
  outlineColor: '#0e6a4a',
};

const panelStyle = {
  background: '#fff',
  border: '1px solid #dce8e1',
  borderRadius: 18,
  padding: 'clamp(16px, 2.2vw, 24px)',
  boxShadow: '0 10px 28px rgba(10,45,31,.055)',
};

const emeraldButton = {
  border: '1px solid #0d3b29',
  borderRadius: 10,
  padding: '10px 15px',
  background: 'linear-gradient(135deg,#0d3b29,#0e4a35)',
  color: '#fff',
  fontWeight: 800,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  minHeight: 42,
  boxShadow: '0 5px 12px rgba(13,59,41,.16)',
};

const subtleButton = {
  border: '1px solid #cbd9d0',
  borderRadius: 10,
  padding: '9px 13px',
  background: '#f6faf7',
  color: '#174632',
  fontWeight: 800,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  minHeight: 40,
};


// Strict local date + time parsing.
// Missing or invalid end times never cause automatic expiry.
function parseEventEnd(event) {
  if (!event?.date || !event?.endTime) {
    return null;
  }

  const dateMatch = String(event.date)
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!dateMatch) {
    return null;
  }

  const time = String(event.endTime).trim();

  let hour;
  let minute;

  const twelveHour = time.match(
    /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i
  );

  const twentyFourHour = time.match(
    /^(\d{1,2}):(\d{2})$/
  );

  if (twelveHour) {
    hour = Number(twelveHour[1]) % 12;
    minute = Number(twelveHour[2]);

    if (twelveHour[3].toUpperCase() === 'PM') {
      hour += 12;
    }
  } else if (twentyFourHour) {
    hour = Number(twentyFourHour[1]);
    minute = Number(twentyFourHour[2]);
  } else {
    return null;
  }

  if (
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  const [, year, month, day] = dateMatch;

  // Use the user's local timezone.
  const end = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    hour,
    minute,
    0,
    0
  );

  // Reject impossible calendar dates.
  if (
    Number.isNaN(end.getTime()) ||
    end.getFullYear() !== Number(year) ||
    end.getMonth() !== Number(month) - 1 ||
    end.getDate() !== Number(day)
  ) {
    return null;
  }

  return end;
}


function formatDate(value) {
  if (!value) {
    return 'Date not set';
  }

  const dateMatch = String(value)
    .match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!dateMatch) {
    return value;
  }

  const [, year, month, day] = dateMatch;

  const date = new Date(
    Number(year),
    Number(month) - 1,
    Number(day)
  );

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}


function formatTime(value) {
  if (!value) {
    return '';
  }

  const text = String(value).trim();

  const twelveHour = text.match(
    /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i
  );

  if (twelveHour) {
    return `${String(Number(twelveHour[1])).padStart(2, '0')}:${twelveHour[2]} ${twelveHour[3].toUpperCase()}`;
  }

  const match = text.match(/^(\d{1,2}):(\d{2})$/);

  if (!match) {
    return text;
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);

  if (hour > 23 || minute > 59) {
    return text;
  }

  const date = new Date(
    2000,
    0,
    1,
    hour,
    minute,
    0,
    0
  );

  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}


// Dark emerald heading card.
function HeadingCard({
  eyebrow,
  title,
  subtitle,
  count,
}) {
  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 18,
        padding: '20px 22px',
        background:
          'linear-gradient(120deg,#0d3b29 0%,#0e3f2d 100%)',
        border: '1px solid rgba(243,198,79,.34)',
        boxShadow: '0 12px 28px rgba(8,48,31,.16)',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 190,
          height: 190,
          borderRadius: '50%',
          border: '1px solid rgba(243,198,79,.16)',
          right: -60,
          top: -105,
          boxShadow:
            '0 0 0 24px rgba(243,198,79,.035),0 0 0 48px rgba(243,198,79,.025)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          color: '#f3c64f',
          fontSize: 10,
          fontWeight: 900,
          letterSpacing: '2px',
          textTransform: 'uppercase',
          marginBottom: 8,
        }}
      >
        {eyebrow}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <h2
          style={{
            margin: 0,
            color: '#fff',
            fontSize: 'clamp(19px,2.4vw,25px)',
            lineHeight: 1.2,
            fontWeight: 900,
          }}
        >
          {title}
        </h2>

        {count !== undefined && (
          <span
            style={{
              color: '#fff',
              background: 'rgba(255,255,255,.12)',
              border: '1px solid rgba(255,255,255,.24)',
              borderRadius: 999,
              padding: '6px 11px',
              fontSize: 12,
              fontWeight: 900,
            }}
          >
            {count} active
          </span>
        )}
      </div>

      {subtitle && (
        <p
          style={{
            color: '#e2ece6',
            margin: '9px 0 0',
            maxWidth: 850,
            fontSize: 13,
            lineHeight: 1.65,
          }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}


// Animated event card.
function EventCard({
  event,
  count,
  onEdit,
  onArchive,
  archived = false,
  onRestore,
}) {
  const [leaving, setLeaving] = useState(false);

  const runArchive = () => {
    if (
      window.confirm(
        `Archive "${event.title}"? Student registrations and attendance history will be preserved.`
      )
    ) {
      setLeaving(true);

      window.setTimeout(() => {
        onArchive(event.id);
      }, 180);
    }
  };

  const timeLabel =
    event.startTime || event.endTime
      ? `${
          event.startTime
            ? formatTime(event.startTime)
            : 'Start time not set'
        }${
          event.endTime
            ? ` – ${formatTime(event.endTime)}`
            : ' – End time not set'
        }`
      : 'Time not set';

  return (
    <article
      className={`murabbi-event-card${leaving ? ' is-leaving' : ''}`}
      style={{
        background: '#fff',
        border: '1px solid #dce8e1',
        borderRadius: 16,
        padding: 17,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        minWidth: 0,
        boxShadow: '0 7px 20px rgba(15,55,37,.055)',
        opacity: archived ? 0.9 : 1,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            borderRadius: 999,
            padding: '6px 10px',
            background: '#e6f3eb',
            color: '#145536',
            fontSize: 11,
            fontWeight: 900,
          }}
        >
          {event.category || 'Community event'}
        </span>

        {archived && (
          <span
            style={{
              color: '#64748b',
              background: '#f1f5f9',
              borderRadius: 999,
              padding: '5px 9px',
              fontSize: 10,
              fontWeight: 900,
            }}
          >
            ARCHIVED
          </span>
        )}
      </div>

      <h3
        style={{
          margin: 0,
          color: '#123b2b',
          fontSize: 17,
          lineHeight: 1.35,
          fontWeight: 900,
          overflowWrap: 'anywhere',
        }}
      >
        {event.title}
      </h3>

      <p
        style={{
          color: '#526b5e',
          fontSize: 13,
          lineHeight: 1.6,
          margin: 0,
          minHeight: 20,
        }}
      >
        {event.description ||
          event.details ||
          'No event details added.'}
      </p>

      <div
        style={{
          display: 'grid',
          gap: 8,
          padding: '11px 12px',
          borderRadius: 12,
          background: '#f6faf7',
          border: '1px solid #e7efe9',
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: 8,
            alignItems: 'center',
            color: '#365c49',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          <CalendarDays size={15} color="#0d7650" />
          {formatDate(event.date)}
          {(event.startTime || event.endTime) &&
            ` • ${timeLabel}`}
        </div>

        <div
          style={{
            display: 'flex',
            gap: 8,
            alignItems: 'center',
            color: '#365c49',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          <MapPin size={15} color="#0d7650" />
          {event.venue ||
            event.location ||
            'Venue not set'}
        </div>

        <div
          style={{
            display: 'flex',
            gap: 8,
            alignItems: 'center',
            color: '#365c49',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          <Users size={15} color="#0d7650" />
          {count} registered /{' '}
          {Number(event.capacity) > 0
            ? `${event.capacity} capacity`
            : 'Capacity not set'}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          gap: 8,
          flexWrap: 'wrap',
          marginTop: 'auto',
          paddingTop: 3,
        }}
      >
        {archived ? (
          <button
            type="button"
            style={subtleButton}
            onClick={() => onRestore(event)}
          >
            <RotateCcw size={14} />
            Restore event
          </button>
        ) : (
          <>
            <button
              type="button"
              style={subtleButton}
              onClick={() => onEdit(event)}
            >
              <Pencil size={14} />
              Edit
            </button>

            <button
              type="button"
              style={{
                ...subtleButton,
                color: '#9f2d25',
                borderColor: '#f0c8c4',
                background: '#fff8f7',
              }}
              onClick={runArchive}
            >
              <Archive size={14} />
              Archive
            </button>
          </>
        )}
      </div>
    </article>
  );
}


export default function EventsManagement({
  programs = [],
  participation = [],
  onSave,
  onDelete,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const expiredIds = useRef(new Set());
  const onDeleteRef = useRef(onDelete);

  onDeleteRef.current = onDelete;

  const safePrograms = Array.isArray(programs)
    ? programs
    : [];

  const safeParticipation = Array.isArray(participation)
    ? participation
    : [];


  // Scheduled events: only genuinely archived events are excluded.
  const activeEvents = useMemo(
    () =>
      safePrograms
        .filter(
          (event) =>
            event.isArchived !== true &&
            !event.archivedAt
        )
        .sort((a, b) =>
          `${a.date || '9999'} ${a.startTime || ''}`.localeCompare(
            `${b.date || '9999'} ${b.startTime || ''}`
          )
        ),
    [safePrograms]
  );


  const archivedEvents = useMemo(
    () =>
      safePrograms
        .filter(
          (event) =>
            event.isArchived === true ||
            Boolean(event.archivedAt)
        )
        .sort((a, b) =>
          String(b.archivedAt || '').localeCompare(
            String(a.archivedAt || '')
          )
        ),
    [safePrograms]
  );


  // Auto-expiry: requires a valid date AND explicit valid end time.
  const archiveExpiredEvents = useCallback(() => {
    const now = Date.now();

    safePrograms.forEach((event) => {
      if (
        !event?.id ||
        event.isArchived === true ||
        event.archivedAt ||
        expiredIds.current.has(event.id)
      ) {
        return;
      }

      const end = parseEventEnd(event);

      // Invalid/missing date or endTime returns null.
      // Only expire when the current local time is strictly after the end.
      if (end && now > end.getTime()) {
        expiredIds.current.add(event.id);

        try {
          const result = onDeleteRef.current?.(event.id);

          if (result && typeof result.then === 'function') {
            result.catch(() => {
              expiredIds.current.delete(event.id);
            });
          }
        } catch (e) {
          expiredIds.current.delete(event.id);
        }
      }
    });
  }, [safePrograms]);


  useEffect(() => {
    archiveExpiredEvents();

    const timer = window.setInterval(
      archiveExpiredEvents,
      30000
    );

    return () => window.clearInterval(timer);
  }, [archiveExpiredEvents]);


  const setField = (key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };


  const startEdit = (event) => {
    setForm({
      ...EMPTY_FORM,
      title: event.title || '',
      category: event.category || 'Volunteering',
      date: event.date || '',
      startTime: event.startTime || '',
      endTime: event.endTime || '',
      venue: event.venue || event.location || '',
      capacity: event.capacity ?? '',
      description:
        event.description || event.details || '',
    });

    setEditing(event.id);
    setError('');

    window.scrollTo?.({
      top: 0,
      behavior: 'smooth',
    });
  };


  const submit = async (e) => {
    e.preventDefault();

    if (!form.title.trim()) {
      return setError('Event title is required.');
    }

    if (!form.date) {
      return setError('Please select the event date.');
    }

    if (!form.startTime) {
      return setError('Please select the event start time.');
    }

    if (!form.endTime) {
      return setError('Please select the event end time.');
    }

    if (form.endTime <= form.startTime) {
      return setError(
        'End time must be later than start time.'
      );
    }

    if (
      !String(form.capacity).trim() ||
      !/^\d+$/.test(String(form.capacity).trim()) ||
      Number(form.capacity) < 1 ||
      Number(form.capacity) > 100000
    ) {
      return setError(
        'Enter a valid capacity of at least 1 student.'
      );
    }

    if (!form.venue.trim()) {
      return setError('Please enter the event venue.');
    }

    if (!form.description.trim()) {
      return setError(
        'Please enter the event details / description.'
      );
    }

    setError('');
    setSaving(true);

    try {
      const payload = {
        ...form,
        id: editing || undefined,
        title: form.title.trim(),
        venue: form.venue.trim(),
        capacity: Number(form.capacity),
        description: form.description.trim(),
        details: form.description.trim(),
      };

      await Promise.resolve(
        onSave?.(payload, Boolean(editing))
      );

      setForm(EMPTY_FORM);
      setEditing('');
    } catch (saveError) {
      setError(
        saveError?.message ||
          'Could not save this event. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };


  const restoreEvent = async (event) => {
    try {
      await Promise.resolve(
        onSave?.(
          {
            ...event,
            archivedAt: null,
            isArchived: false,
          },
          true
        )
      );
    } catch (restoreError) {
      setError(
        restoreError?.message ||
          'Could not restore this event.'
      );
    }
  };


  return (
    <div
      className="murabbi-events-page"
      style={{
        display: 'grid',
        gap: 18,
      }}
    >
      <style>{`
        .murabbi-events-page * {
          box-sizing: border-box;
        }

        .murabbi-event-card {
          animation: murabbiEventEnter .38s cubic-bezier(.2,.75,.25,1) both;
          transition:
            transform .2s ease,
            border-color .2s ease,
            box-shadow .2s ease,
            opacity .18s ease;
        }

        .murabbi-event-card:hover {
          transform: translateY(-4px);
          border-color: #79aa8d !important;
          box-shadow: 0 15px 30px rgba(13,59,41,.12) !important;
        }

        .murabbi-event-card.is-leaving {
          opacity: 0;
          transform: translateY(8px) scale(.985);
        }

        .murabbi-events-page input:focus,
        .murabbi-events-page select:focus,
        .murabbi-events-page textarea:focus {
          outline: 3px solid rgba(14,106,74,.13);
          border-color: #0e6a4a;
        }

        @keyframes murabbiEventEnter {
          from {
            opacity: 0;
            transform: translateY(12px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media(prefers-reduced-motion:reduce) {
          .murabbi-event-card {
            animation: none;
            transition: none;
          }

          .murabbi-event-card:hover {
            transform: none;
          }
        }
      `}</style>


      <HeadingCard
        eyebrow="Administrator portal · Community"
        title="Events Management"
        subtitle="Schedule community events and control venue, date and registration capacity. Published events appear in the student community area."
      />


      {/* CREATE / EDIT EVENT FORM */}
      <section style={panelStyle}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 16,
          }}
        >
          <span
            style={{
              width: 38,
              height: 38,
              borderRadius: 11,
              display: 'grid',
              placeItems: 'center',
              color: '#f3c64f',
              background: '#0d3b29',
            }}
          >
            <CalendarClock size={19} />
          </span>

          <div>
            <h3
              style={{
                margin: 0,
                color: '#123b2b',
                fontSize: 17,
                fontWeight: 900,
              }}
            >
              {editing
                ? 'Edit event details'
                : 'Create a community event'}
            </h3>

            <p
              style={{
                margin: '3px 0 0',
                color: '#64766d',
                fontSize: 12,
              }}
            >
              Add the schedule, venue and registration details.
            </p>
          </div>
        </div>


        <form
          onSubmit={submit}
          style={{
            display: 'grid',
            gap: 12,
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fit,minmax(min(100%,210px),1fr))',
              gap: 11,
            }}
          >
            <label
              style={{
                display: 'grid',
                gap: 6,
                color: '#365747',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              Event title

              <input
                style={inputStyle}
                placeholder="Event title"
                value={form.title}
                onChange={(e) =>
                  setField('title', e.target.value)
                }
              />
            </label>


            <label
              style={{
                display: 'grid',
                gap: 6,
                color: '#365747',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              Category

              <select
                style={inputStyle}
                value={form.category}
                onChange={(e) =>
                  setField('category', e.target.value)
                }
              >
                {categories.map((category) => (
                  <option
                    key={category}
                    value={category}
                  >
                    {category}
                  </option>
                ))}
              </select>
            </label>


            <label
              style={{
                display: 'grid',
                gap: 6,
                color: '#365747',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              Event date

              <input
                style={inputStyle}
                type="date"
                required
                value={form.date}
                onChange={(e) =>
                  setField('date', e.target.value)
                }
              />
            </label>


            <label
              style={{
                display: 'grid',
                gap: 6,
                color: '#365747',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              Start time

              <input
                style={inputStyle}
                type="time"
                required
                value={form.startTime}
                onChange={(e) =>
                  setField('startTime', e.target.value)
                }
              />
            </label>


            <label
              style={{
                display: 'grid',
                gap: 6,
                color: '#365747',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              End time

              <input
                style={inputStyle}
                type="time"
                required
                value={form.endTime}
                onChange={(e) =>
                  setField('endTime', e.target.value)
                }
              />
            </label>


            <label
              style={{
                display: 'grid',
                gap: 6,
                color: '#365747',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              Venue

              <input
                style={inputStyle}
                placeholder="Venue"
                required
                value={form.venue}
                onChange={(e) =>
                  setField('venue', e.target.value)
                }
              />
            </label>


            <label
              style={{
                display: 'grid',
                gap: 6,
                color: '#365747',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              Capacity (max seats)

              <input
                style={inputStyle}
                type="number"
                min="1"
                max="100000"
                step="1"
                required
                placeholder="e.g. 30 students"
                value={form.capacity}
                onChange={(e) =>
                  setField('capacity', e.target.value)
                }
              />
            </label>
          </div>


          <label
            style={{
              display: 'grid',
              gap: 6,
              color: '#365747',
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            Event details

            <textarea
              style={{
                ...inputStyle,
                minHeight: 88,
                resize: 'vertical',
              }}
              placeholder="Event details"
              required
              value={form.description}
              onChange={(e) =>
                setField('description', e.target.value)
              }
            />
          </label>


          {error && (
            <p
              role="alert"
              style={{
                margin: 0,
                padding: '10px 12px',
                borderRadius: 9,
                background: '#fff1f0',
                border: '1px solid #f2c7c3',
                color: '#a12620',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {error}
            </p>
          )}


          <div
            style={{
              display: 'flex',
              gap: 9,
              flexWrap: 'wrap',
            }}
          >
            <button
              type="submit"
              disabled={saving}
              style={{
                ...emeraldButton,
                opacity: saving ? 0.65 : 1,
                cursor: saving ? 'wait' : 'pointer',
              }}
            >
              <Plus size={16} />

              {saving
                ? 'Saving…'
                : editing
                  ? 'Save event changes'
                  : 'Create event'}
            </button>


            {editing && (
              <button
                type="button"
                style={subtleButton}
                onClick={() => {
                  setForm(EMPTY_FORM);
                  setEditing('');
                  setError('');
                }}
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>


      {/* SCHEDULED EVENTS */}
      <section
        style={{
          display: 'grid',
          gap: 13,
        }}
      >
        <HeadingCard
          eyebrow="Live schedule"
          title="Scheduled events"
          subtitle="Active events are listed below. Events are automatically archived after their scheduled end time."
          count={activeEvents.length}
        />


        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit,minmax(min(100%,275px),1fr))',
            gap: 14,
            alignItems: 'stretch',
          }}
        >
          {activeEvents.map((event) => {
            const count = safeParticipation.filter(
              (record) =>
                record.programId === event.id ||
                record.programTitle === event.title ||
                record.programName === event.title
            ).length;

            return (
              <EventCard
                key={event.id}
                event={event}
                count={count}
                onEdit={startEdit}
                onArchive={onDelete}
              />
            );
          })}


          {!activeEvents.length && (
            <div
              style={{
                ...panelStyle,
                gridColumn: '1 / -1',
                textAlign: 'center',
                padding: 28,
              }}
            >
              <Sparkles
                size={23}
                color="#0e7650"
              />

              <p
                style={{
                  margin: '8px 0 0',
                  color: '#526b5e',
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                No active events scheduled. Create your first event above.
              </p>
            </div>
          )}
        </div>
      </section>


      {/* ARCHIVED EVENTS */}
      {archivedEvents.length > 0 && (
        <section
          style={{
            display: 'grid',
            gap: 13,
          }}
        >
          <div
            style={{
              ...panelStyle,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
              background: '#f6f9f7',
            }}
          >
            <div>
              <div
                style={{
                  color: '#b18a2f',
                  fontSize: 10,
                  fontWeight: 900,
                  letterSpacing: '1.7px',
                  textTransform: 'uppercase',
                }}
              >
                Event history
              </div>

              <h3
                style={{
                  color: '#174632',
                  margin: '4px 0 0',
                  fontSize: 17,
                }}
              >
                Archived events ({archivedEvents.length})
              </h3>
            </div>

            <span
              style={{
                color: '#526b5e',
                fontSize: 12,
              }}
            >
              Registrations and participation history are preserved.
            </span>
          </div>


          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fit,minmax(min(100%,275px),1fr))',
              gap: 14,
            }}
          >
            {archivedEvents.map((event) => {
              const count = safeParticipation.filter(
                (record) =>
                  record.programId === event.id ||
                  record.programTitle === event.title ||
                  record.programName === event.title
              ).length;

              return (
                <EventCard
                  key={event.id}
                  event={event}
                  count={count}
                  archived
                  onRestore={restoreEvent}
                />
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}