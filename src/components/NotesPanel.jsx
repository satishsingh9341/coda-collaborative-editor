import { useState, useEffect } from 'react';

export default function NotesPanel({ yNotes, peers, currentUser, onClose }) {
  const [notes, setNotes] = useState([]);
  const [text, setText] = useState('');

  useEffect(() => {
    if (!yNotes) return;
    const sync = () => setNotes(yNotes.toArray());
    sync();
    yNotes.observe(sync);
    return () => yNotes.unobserve(sync);
  }, [yNotes]);

  const currentUserId = currentUser?.id || currentUser?._id;

  const isAuthorOnline = (note) => {
    return peers.some(
      (p) =>
        (note.authorId && p.id && String(p.id) === String(note.authorId)) ||
        (p.name && p.name === note.author)
    );
  };

  const addNote = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !yNotes) return;
    yNotes.push([
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        text: trimmed,
        author: currentUser?.username || 'User',
        authorId: currentUserId || '',
        color: currentUser?.color || '#7c3aed',
        ts: Date.now(),
      },
    ]);
    setText('');
  };

  const deleteNote = (index) => {
    if (!yNotes) return;
    yNotes.delete(index, 1);
  };

  const fmtTime = (ts) =>
    new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <aside className="notes-panel" aria-label="Editor Notes">
      <div className="notes-header">
        <span className="notes-title">NOTES ({notes.length})</span>
        <button className="notes-close-btn" onClick={onClose} title="Hide Notes">
          ×
        </button>
      </div>

      <form className="notes-form" onSubmit={addNote}>
        <textarea
          className="notes-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a note for your team…"
          rows={3}
          maxLength={400}
        />
        <button type="submit" className="btn-primary notes-add-btn" disabled={!text.trim()}>
          + Add Note
        </button>
      </form>

      <div className="notes-list">
        {notes.length === 0 ? (
          <div className="notes-empty">
            No notes yet. Add a note to share reminders or line tasks with your team.
          </div>
        ) : (
          [...notes].reverse().map((note, revIdx) => {
            const actualIndex = notes.length - 1 - revIdx;
            const online = isAuthorOnline(note);
            const isOwn =
              (note.authorId && currentUserId && String(note.authorId) === String(currentUserId)) ||
              note.author === currentUser?.username;

            return (
              <div key={note.id || actualIndex} className="note-card">
                <div className="note-card-header">
                  <div className="note-author-wrap">
                    <span className="note-author-dot" style={{ background: note.color || '#7c3aed' }} />
                    <span className="note-author-name">{note.author}</span>
                  </div>
                  <span className={`note-status-badge ${online ? 'online' : 'offline'}`}>
                    {online ? '● Online' : '○ Offline'}
                  </span>
                </div>

                <div className="note-card-body">{note.text}</div>

                <div className="note-card-footer">
                  <span className="note-time">{fmtTime(note.ts)}</span>
                  {isOwn && (
                    <button
                      type="button"
                      className="note-delete-btn"
                      onClick={() => deleteNote(actualIndex)}
                      title="Delete note"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
