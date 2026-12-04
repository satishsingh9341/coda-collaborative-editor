import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';

const LANGUAGES = [
  'javascript', 'typescript', 'python', 'go', 'rust',
  'java', 'cpp', 'csharp', 'html', 'css', 'bash',
];

const LANG_ICONS = {
  javascript: 'JS', typescript: 'TS', python: 'PY', go: 'GO',
  rust: 'RS', java: 'JA', cpp: 'C+', csharp: 'C#',
  html: 'HT', css: 'CS', bash: 'SH',
};

const AGO = (date) => {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

export default function Dashboard() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', language: 'javascript', teamId: '', passcode: '' });
  const [showForm, setShowForm] = useState(false);
  const [teamId, setTeamId] = useState('');
  const [passcode, setPasscode] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/rooms')
      .then(({ data }) => setRooms(data))
      .catch(() => setRooms([]))
      .finally(() => setLoading(false));
  }, []);

  const createRoom = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setCreating(true);
    setError('');
    try {
      const { data } = await api.post('/rooms', form);
      navigate(`/room/${data._id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create room');
      setCreating(false);
    }
  };

  const joinByTeam = async (e) => {
    e?.preventDefault();
    if (!teamId.trim() || !passcode.trim()) return;
    setJoining(true);
    setJoinError('');
    try {
      const { data } = await api.post('/rooms/join', {
        teamId: teamId.trim(),
        passcode: passcode.trim(),
      });
      if (data.user) updateUser(data.user);
      navigate(`/room/${data.room._id}`);
    } catch (err) {
      setJoinError(err.response?.data?.error || 'Invalid Team ID or 4-digit passcode');
    } finally {
      setJoining(false);
    }
  };

  const deleteRoom = async (id, e) => {
    e.stopPropagation();
    await api.delete(`/rooms/${id}`);
    setRooms((r) => r.filter((x) => x._id !== id));
  };

  return (
    <div className="dashboard">
      <aside className="dash-sidebar">
        <div className="dash-logo">coda</div>
        <nav className="dash-nav">
          <div className="dash-nav-item active">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/></svg>
            My Rooms
          </div>
        </nav>
        <div className="dash-user">
          <div className="dash-avatar" style={{ background: user?.color || '#61afef' }}>
            {user?.username?.[0]?.toUpperCase()}
          </div>
          <div className="dash-username">{user?.username}</div>
          <button className="dash-logout" onClick={logout} title="Sign out">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5-5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/></svg>
          </button>
        </div>
      </aside>

      <main className="dash-main">
        <header className="dash-header">
          <div>
            <h1>My Rooms</h1>
            <p>Enter a Team ID &amp; 4-digit Passcode to join, or create a new room.</p>
          </div>
          <div className="dash-header-actions">
            <form className="join-team-box" onSubmit={joinByTeam}>
              <div className="join-row">
                <input
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value)}
                  placeholder="Team ID (e.g. 123456)"
                  className="join-input team-id-input"
                  aria-label="Team ID"
                />
                <input
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="4-digit Passcode"
                  className="join-input passcode-input"
                  maxLength={4}
                  inputMode="numeric"
                  aria-label="4-digit Passcode"
                />
                <button
                  type="submit"
                  className="btn-secondary"
                  disabled={joining || !teamId.trim() || passcode.trim().length !== 4}
                >
                  {joining ? 'Joining…' : 'Join Team'}
                </button>
              </div>
              <div className="join-hint">
                Demo Team ID: <code>123456</code> · Passcode: <code>4564</code>
              </div>
              {joinError && <div className="form-error join-error">{joinError}</div>}
            </form>
            <button className="btn-primary" onClick={() => setShowForm(true)}>
              + New Room
            </button>
          </div>
        </header>

        {showForm && (
          <div className="modal-backdrop" onClick={() => setShowForm(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h2>New Room</h2>
              <form onSubmit={createRoom}>
                <div className="field">
                  <label>Room name</label>
                  <input
                    autoFocus
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Algorithm practice"
                    required
                  />
                </div>
                <div className="field">
                  <label>Language</label>
                  <select
                    value={form.language}
                    onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}
                  >
                    {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Team ID (Optional — auto-generated if blank)</label>
                  <input
                    value={form.teamId}
                    onChange={(e) => setForm((f) => ({ ...f, teamId: e.target.value }))}
                    placeholder="e.g. 123456"
                  />
                </div>
                <div className="field">
                  <label>4-Digit Passcode (Optional — auto-generated if blank)</label>
                  <input
                    value={form.passcode}
                    onChange={(e) => setForm((f) => ({ ...f, passcode: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                    placeholder="e.g. 4564"
                    maxLength={4}
                    inputMode="numeric"
                  />
                </div>
                {error && <div className="form-error">{error}</div>}
                <div className="modal-actions">
                  <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary" disabled={creating}>
                    {creating ? 'Creating…' : 'Create Room'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {loading ? (
          <div className="dash-empty">Loading rooms…</div>
        ) : rooms.length === 0 ? (
          <div className="dash-empty">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="currentColor" opacity=".2"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm7 13H5v-.23c0-.62.28-1.2.76-1.58C7.47 15.82 9.64 15 12 15s4.53.82 6.24 2.19c.48.38.76.97.76 1.58V19z"/></svg>
            <p>No rooms yet. Join with Team ID &amp; Passcode or create a new room.</p>
            <button className="btn-primary" onClick={() => setShowForm(true)}>Create Room</button>
          </div>
        ) : (
          <div className="room-grid">
            {rooms.map((room) => (
              <div
                key={room._id}
                className="room-card"
                onClick={() => navigate(`/room/${room._id}`)}
              >
                <div className="room-card-header">
                  <span className="room-lang-badge">{LANG_ICONS[room.language] || room.language.slice(0, 2).toUpperCase()}</span>
                  <button
                    className="room-delete"
                    onClick={(e) => deleteRoom(room._id, e)}
                    title="Delete room"
                  >
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                  </button>
                </div>
                <div className="room-card-name">{room.name}</div>
                <div className="room-card-meta">
                  <span>{room.language}</span>
                  <span>{AGO(room.createdAt)}</span>
                </div>
                <div className="room-card-creds">
                  <span>Team ID: <strong>{room.teamId || room._id}</strong></span>
                  {room.passcode && <span>Passcode: <strong>{room.passcode}</strong></span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
