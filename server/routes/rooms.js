const router = require('express').Router();
const { store } = require('../store');
const { authenticate } = require('../middleware/auth');
const handleLobby = require('../lobby');

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const rooms = await store.rooms.findByUser(req.user.id);
    res.json(rooms);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, language = 'javascript', teamId, passcode, isPublic = false } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Room name is required' });
    if (passcode && !/^\d{4}$/.test(String(passcode).trim())) {
      return res.status(400).json({ error: 'Passcode must be a 4-digit number' });
    }
    const room = await store.rooms.create({
      name,
      language,
      teamId: teamId ? String(teamId).trim() : undefined,
      passcode: passcode ? String(passcode).trim() : undefined,
      isPublic,
      createdBy: req.user.id,
      creatorInfo: { username: req.user.username, color: req.user.color },
    });
    res.status(201).json(room);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: 'Team ID is already taken' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

// Join a room by Team ID + 4-digit passcode and save user in DB for future auto-open
router.post('/join', async (req, res) => {
  try {
    const teamId = String(req.body?.teamId || '').trim();
    const passcode = String(req.body?.passcode || '').trim();
    if (!teamId || !passcode) {
      return res.status(400).json({ error: 'Team ID and 4-digit passcode are required' });
    }
    if (!/^\d{4}$/.test(passcode)) {
      return res.status(400).json({ error: 'Passcode must be 4 digits' });
    }

    const room = (await store.rooms.findByTeamId(teamId)) || (await store.rooms.findById(teamId));
    if (!room || String(room.passcode) !== passcode) {
      return res.status(403).json({ error: 'Invalid Team ID or 4-digit passcode' });
    }

    await store.rooms.addMember(room._id, req.user.id);
    const updatedUser = await store.users.setLastRoom(req.user.id, room._id);

    if (!handleLobby.approvedUsers.has(room._id)) {
      handleLobby.approvedUsers.set(room._id, new Set());
    }
    handleLobby.approvedUsers.get(room._id).add(String(req.user.id));

    res.json({ room, user: updatedUser });
  } catch (err) {
    console.error('[rooms/join] error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const room = await store.rooms.findById(req.params.id);
    if (!room) return res.status(404).json({ error: 'Room not found' });
    res.json(room);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const { language, name } = req.body;
    const patch = {};
    if (language) patch.language = language;
    if (name) patch.name = name.trim();
    const room = await store.rooms.update(req.params.id, req.user.id, patch);
    if (!room) return res.status(404).json({ error: 'Room not found' });
    res.json(room);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const room = await store.rooms.delete(req.params.id, req.user.id);
    if (!room) return res.status(404).json({ error: 'Room not found' });
    res.json({ message: 'Room deleted' });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
