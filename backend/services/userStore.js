import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import User from '../models/User.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jsonPath = path.resolve(__dirname, '../data/users.json');
const usingMongo = () => mongoose.connection.readyState === 1;

async function readLocal() {
  await fs.mkdir(path.dirname(jsonPath), { recursive: true });
  try { return JSON.parse(await fs.readFile(jsonPath, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
}
async function writeLocal(rows) {
  await fs.mkdir(path.dirname(jsonPath), { recursive: true });
  await fs.writeFile(jsonPath, JSON.stringify(rows, null, 2));
}

export async function saveUser({ email, name, phoneNumber }) {
  const clean = { email: email.toLowerCase().trim(), name: name.trim(), phoneNumber: phoneNumber.trim(), phoneVerified: false };
  if (usingMongo()) {
    return User.findOneAndUpdate({ email: clean.email }, { $set: clean }, { new: true, upsert: true, setDefaultsOnInsert: true }).select('-__v').lean();
  }
  const rows = await readLocal();
  const index = rows.findIndex((row) => row.email === clean.email);
  const now = new Date().toISOString();
  if (index >= 0) rows[index] = { ...rows[index], ...clean, updatedAt: now };
  else rows.unshift({ _id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, ...clean, createdAt: now, updatedAt: now });
  await writeLocal(rows);
  return rows[index >= 0 ? index : 0];
}

export async function findUserById(id) {
  if (usingMongo()) {
    if (!mongoose.isValidObjectId(id)) return null;
    return User.findById(id).select('-__v').lean();
  }
  return (await readLocal()).find((row) => row._id === id) || null;
}
