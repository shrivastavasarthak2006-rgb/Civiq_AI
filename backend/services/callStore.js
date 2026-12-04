import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import Call from '../models/Call.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../data');
const jsonPath = path.join(dataDir, 'calls.json');

async function readLocal() {
  await fs.mkdir(dataDir, { recursive: true });
  try { return JSON.parse(await fs.readFile(jsonPath, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
}
async function writeLocal(rows) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(jsonPath, JSON.stringify(rows, null, 2));
}
const usingMongo = () => mongoose.connection.readyState === 1;
const phoneKey = (value = '') => String(value).replace(/\D/g, '').slice(-10);
const isRealPhone = (value = '') => phoneKey(value).length === 10;

export async function upsertCall(query, updates) {
  const cleanUpdates = { ...updates, lastWebhookAt: new Date() };
  if (usingMongo()) {
    const filter = {};
    if (query.conversationId) filter.conversationId = query.conversationId;
    else if (query.exotelCallSid) filter.exotelCallSid = query.exotelCallSid;
    else if (query.callerNumber && query.callerNumber !== 'Not available') filter.callerNumber = query.callerNumber;

    let existing = Object.keys(filter).length ? await Call.findOne(filter) : null;
    // Exotel and ElevenLabs send different IDs. For a single caller's same recent demo call,
    // join the two records when the other provider's ID has not been attached yet.
    if (!existing && isRealPhone(query.callerNumber)) {
      const missingOtherId = query.conversationId
        ? { exotelCallSid: { $exists: true }, conversationId: { $exists: false } }
        : { conversationId: { $exists: true }, exotelCallSid: { $exists: false } };
      existing = await Call.findOne({
        createdAt: { $gte: new Date(Date.now() - 2 * 60 * 60 * 1000) },
        $or: [
          { callerNumber: query.callerNumber },
          { callerNumber: { $regex: phoneKey(query.callerNumber).slice(-6) + '$' } }
        ],
        ...missingOtherId
      }).sort({ createdAt: -1 });
    }
    if (existing) return Call.findByIdAndUpdate(existing._id, { $set: cleanUpdates }, { new: true });
    if (!Object.keys(filter).length) return Call.create(cleanUpdates);
    return Call.findOneAndUpdate(filter, { $set: cleanUpdates, $setOnInsert: query }, { new: true, upsert: true, setDefaultsOnInsert: true });
  }

  const rows = await readLocal();
  let index = -1;
  if (query.conversationId) index = rows.findIndex((row) => row.conversationId === query.conversationId);
  if (index < 0 && query.exotelCallSid) index = rows.findIndex((row) => row.exotelCallSid === query.exotelCallSid);
  if (index < 0 && isRealPhone(query.callerNumber)) {
    index = rows.findIndex((row) => {
      const recent = Date.now() - new Date(row.createdAt || 0).getTime() <= 2 * 60 * 60 * 1000;
      const sameNumber = phoneKey(row.callerNumber) === phoneKey(query.callerNumber);
      const complementaryIdMissing = query.conversationId ? Boolean(row.exotelCallSid) && !row.conversationId : Boolean(row.conversationId) && !row.exotelCallSid;
      return recent && sameNumber && complementaryIdMissing;
    });
  }
  const now = new Date().toISOString();
  if (index >= 0) {
    rows[index] = { ...rows[index], ...cleanUpdates, updatedAt: now };
  } else {
    rows.unshift({ _id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, ...query, ...cleanUpdates, createdAt: now, updatedAt: now });
    index = 0;
  }
  await writeLocal(rows);
  return rows[index];
}

export async function listCalls(limit = 50) {
  if (usingMongo()) return Call.find().sort({ createdAt: -1 }).limit(limit).lean();
  return (await readLocal()).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, limit);
}

export async function getCallById(id) {
  if (usingMongo()) {
    if (!mongoose.isValidObjectId(id)) return null;
    return Call.findById(id).lean();
  }
  return (await readLocal()).find((row) => row._id === id) || null;
}

export async function createDemoCall() {
  const transcript = [
    { role: 'agent', message: 'Namaste! Main CIVIQ AI assistant hoon. Aap kis baare mein jaankari chahte hain?', timeInCallSecs: 0 },
    { role: 'user', message: 'Mujhe ek loan app ne 10,000 rupaye ke badle 6,500 rupaye diye. Kya karna chahiye?', timeInCallSecs: 5 },
    { role: 'agent', message: 'Aap app ka naam, loan agreement aur repayment terms check karein. Kisi unknown link par payment na karein.', timeInCallSecs: 12 }
  ];
  return upsertCall({ conversationId: `demo_${Date.now()}` }, {
    callerNumber: '+91 90000 00000 (sample)', callerName: 'Demo Caller', status: 'completed', direction: 'inbound',
    durationSeconds: 34, startedAt: new Date(Date.now() - 34000), endedAt: new Date(), transcript,
    summary: 'Sample only: Caller asked about receiving ₹6,500 against a ₹10,000 loan request. The assistant suggested checking the loan agreement, lender details and repayment terms.',
    callSuccessful: 'success', source: 'demo'
  });
}
