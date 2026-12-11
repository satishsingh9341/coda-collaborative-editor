/**
 * Dual-mode data store.
 * Uses MongoDB when connected, falls back to in-memory Maps automatically.
 */
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const COLORS = [
  '#e06c75', '#98c379', '#e5c07b', '#61afef',
  '#c678dd', '#56b6c2', '#d19a66', '#ff6b6b',
  '#4ecdc4', '#45b7d1',
];

let mongoConnected = false;
const setMongoConnected = (v) => { mongoConnected = v; };
const isMongoConnected = () => mongoConnected;

const genTeamId = () => String(Math.floor(100000 + Math.random() * 900000));
const genPasscode = () => String(Math.floor(1000 + Math.random() * 9000));

// ── In-memory storage ──────────────────────────────────────────────────────────
const _users = new Map();        // id  -> user
const _byEmail = new Map();      // email (lower) -> user
const _rooms = new Map();        // id  -> room

const mem = {
  users: {
    async create({ id: fixedId, username, email, password }) {
      const lc = email.toLowerCase().trim();
      if (_byEmail.has(lc)) throw Object.assign(new Error(), { code: 11000, keyValue: { email } });
      if ([..._users.values()].some(u => u.username === username.trim())) {
        throw Object.assign(new Error(), { code: 11000, keyValue: { username } });
      }
      const id = fixedId || crypto.randomBytes(12).toString('hex');
      const user = {
        _id: id,
        username: username.trim(),
        email: lc,
        password: await bcrypt.hash(password, 10),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        lastRoomId: null,
        joinedRooms: [],
        createdAt: new Date(),
      };
      _users.set(id, user);
      _byEmail.set(lc, user);
      return user;
    },
    findByEmail: (email) => _byEmail.get(email.toLowerCase().trim()) ?? null,
    findById: (id) => _users.get(id) ?? null,
    setLastRoom(userId, roomId) {
      const u = _users.get(userId);
      if (!u) return null;
      u.lastRoomId = roomId;
      if (!u.joinedRooms.includes(roomId)) u.joinedRooms.push(roomId);
      return u;
    },
    comparePassword: (user, pwd) => bcrypt.compare(pwd, user.password),
    toPublic: ({ password, ...rest }) => rest,
  },

  rooms: {
    create({ id: fixedId, name, language = 'javascript', teamId, passcode, isPublic = false, createdBy, creatorInfo }) {
      const id = fixedId || crypto.randomBytes(5).toString('hex');
      const finalTeamId = (teamId && String(teamId).trim()) || genTeamId();
      if ([..._rooms.values()].some(r => r.teamId === finalTeamId)) {
        throw Object.assign(new Error('Team ID already in use'), { code: 11000, keyValue: { teamId: finalTeamId } });
      }
      const room = {
        _id: id,
        name: name.trim(),
        language,
        teamId: finalTeamId,
        passcode: (passcode && String(passcode).trim()) || genPasscode(),
        isPublic,
        createdBy,
        members: [createdBy],
        creatorInfo,
        createdAt: new Date(),
      };
      _rooms.set(id, room);
      return room;
    },
    findByUser(userId) {
      return [..._rooms.values()]
        .filter(r => r.createdBy === userId || (r.members || []).includes(userId))
        .sort((a, b) => b.createdAt - a.createdAt);
    },
    findById: (id) => _rooms.get(id) ?? null,
    findByTeamId: (teamId) => [..._rooms.values()].find(r => r.teamId === String(teamId).trim()) ?? null,
    addMember(roomId, userId) {
      const r = _rooms.get(roomId);
      if (!r) return null;
      if (!r.members) r.members = [r.createdBy];
      if (!r.members.includes(userId)) r.members.push(userId);
      return r;
    },
    update(id, userId, patch) {
      const r = _rooms.get(id);
      if (!r || r.createdBy !== userId) return null;
      Object.assign(r, patch);
      return r;
    },
    delete(id, userId) {
      const r = _rooms.get(id);
      if (!r || r.createdBy !== userId) return null;
      _rooms.delete(id);
      return r;
    },
  },
};

// ── Mongo models (loaded lazily so server starts without mongo) ────────────────
let User, Room;
const getModels = () => {
  if (!User) User = require('./models/User');
  if (!Room) Room = require('./models/Room');
  return { User, Room };
};

// ── Unified API ────────────────────────────────────────────────────────────────
const store = {
  get mode() { return mongoConnected ? 'mongo' : 'memory'; },

  users: {
    async create(data) {
      if (!mongoConnected) {
        await ensureSeeded();
        const u = await mem.users.create(data);
        return mem.users.toPublic(u);
      }
      const u = await getModels().User.create(data);
      return u.toJSON();
    },
    async findByEmail(email) {
      if (!mongoConnected) { await ensureSeeded(); return mem.users.findByEmail(email); }
      return getModels().User.findOne({ email: email.toLowerCase().trim() });
    },
    async findById(id) {
      if (!mongoConnected) { await ensureSeeded(); return mem.users.findById(id); }
      return getModels().User.findById(id);
    },
    async setLastRoom(userId, roomId) {
      if (!mongoConnected) {
        await ensureSeeded();
        const u = mem.users.setLastRoom(userId, roomId);
        return u ? mem.users.toPublic(u) : null;
      }
      const u = await getModels().User.findByIdAndUpdate(
        userId,
        { $set: { lastRoomId: roomId }, $addToSet: { joinedRooms: roomId } },
        { new: true }
      );
      return u ? u.toJSON() : null;
    },
    async comparePassword(user, pwd) {
      if (!mongoConnected) { await ensureSeeded(); return mem.users.comparePassword(user, pwd); }
      return user.comparePassword(pwd);
    },
    toPublic(user) {
      if (!mongoConnected) return mem.users.toPublic(user);
      return typeof user.toJSON === 'function' ? user.toJSON() : user;
    },
  },

  rooms: {
    async create(data) {
      if (!mongoConnected) { await ensureSeeded(); return mem.rooms.create(data); }
      const r = await getModels().Room.create({
        ...data,
        teamId: (data.teamId && String(data.teamId).trim()) || genTeamId(),
        passcode: (data.passcode && String(data.passcode).trim()) || genPasscode(),
        members: [data.createdBy],
      });
      await r.populate('createdBy', 'username color');
      return r.toJSON();
    },
    async findByUser(userId) {
      if (!mongoConnected) { await ensureSeeded(); return mem.rooms.findByUser(userId); }
      return getModels().Room.find({ $or: [{ createdBy: userId }, { members: userId }] })
        .populate('createdBy', 'username color')
        .sort({ createdAt: -1 });
    },
    async findById(id) {
      if (!mongoConnected) { await ensureSeeded(); return mem.rooms.findById(id); }
      return getModels().Room.findById(id).populate('createdBy', 'username color');
    },
    async findByTeamId(teamId) {
      if (!mongoConnected) { await ensureSeeded(); return mem.rooms.findByTeamId(teamId); }
      return getModels().Room.findOne({ teamId: String(teamId).trim() }).populate('createdBy', 'username color');
    },
    async addMember(roomId, userId) {
      if (!mongoConnected) { await ensureSeeded(); return mem.rooms.addMember(roomId, userId); }
      return getModels().Room.findByIdAndUpdate(
        roomId,
        { $addToSet: { members: userId } },
        { new: true }
      ).populate('createdBy', 'username color');
    },
    async update(id, userId, patch) {
      if (!mongoConnected) { await ensureSeeded(); return mem.rooms.update(id, userId, patch); }
      return getModels().Room.findOneAndUpdate(
        { _id: id, createdBy: userId }, patch, { new: true }
      ).populate('createdBy', 'username color');
    },
    async delete(id, userId) {
      if (!mongoConnected) { await ensureSeeded(); return mem.rooms.delete(id, userId); }
      return getModels().Room.findOneAndDelete({ _id: id, createdBy: userId });
    },
  },
};

// Pre-seed demo accounts and sample rooms for in-memory mode (easy for demo/presentation)
const seedPromise = (async function seedDemoData() {
  try {
    const host = await mem.users.create({
      id: 'demo-host-1',
      username: 'Ankit (Host)',
      email: 'student1@coda.dev',
      password: 'password123',
    });
    await mem.users.create({
      id: 'demo-guest-2',
      username: 'Partner (Guest)',
      email: 'student2@coda.dev',
      password: 'password123',
    });
    mem.rooms.create({
      id: 'js-practice',
      name: 'JavaScript Practice Room',
      language: 'javascript',
      teamId: '123456',
      passcode: '4564',
      isPublic: false,
      createdBy: host._id,
      creatorInfo: { username: host.username, color: host.color },
    });
    mem.rooms.create({
      id: 'py-demo',
      name: 'Python Demo Room',
      language: 'python',
      teamId: '654321',
      passcode: '1234',
      isPublic: false,
      createdBy: host._id,
      creatorInfo: { username: host.username, color: host.color },
    });
  } catch (err) {
    console.warn('[store] Demo seed skipped:', err.message);
  }
})();

const ensureSeeded = () => seedPromise;

module.exports = { store, setMongoConnected, isMongoConnected, ensureSeeded };
