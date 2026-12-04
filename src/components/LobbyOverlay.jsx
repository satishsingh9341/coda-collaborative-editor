export default function LobbyOverlay({ status, roomName, onRetry, onBack }) {
  return (
    <div className="lobby-overlay">
      {(status === 'connecting') && (
        <div className="lobby-card">
          <div className="lobby-spinner" />
          <h2 className="lobby-title">Connecting…</h2>
        </div>
      )}

      {status === 'waiting' && (
        <div className="lobby-card">
          <div className="lobby-spinner" />
          <h2 className="lobby-title">Waiting for approval</h2>
          <p className="lobby-sub">
            The room creator must approve your access to{' '}
            <strong>{roomName || 'this room'}</strong>.
          </p>
        </div>
      )}

      {status === 'rejected' && (
        <div className="lobby-card lobby-rejected">
          <div className="lobby-icon">✕</div>
          <h2 className="lobby-title">Access denied</h2>
          <p className="lobby-sub">The creator declined your request to join.</p>
          <button className="btn-primary" onClick={onRetry} style={{ marginTop: '1rem' }}>
            Request again
          </button>
        </div>
      )}

      {status === 'not_found' && (
        <div className="lobby-card lobby-rejected">
          <div className="lobby-icon">!</div>
          <h2 className="lobby-title">Room not found</h2>
          <p className="lobby-sub">
            This room ID does not exist or reset after a server restart.
          </p>
          <button className="btn-primary" onClick={onBack} style={{ marginTop: '1rem' }}>
            Back to Dashboard
          </button>
        </div>
      )}
    </div>
  );
}
