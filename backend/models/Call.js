import mongoose from 'mongoose';

const transcriptTurnSchema = new mongoose.Schema({
  role: { type: String, default: 'unknown' },
  message: { type: String, default: '' },
  timeInCallSecs: { type: Number, default: null }
}, { _id: false });

const callSchema = new mongoose.Schema({
  conversationId: { type: String, index: true, sparse: true, unique: true },
  exotelCallSid: { type: String, index: true, sparse: true, unique: true },
  callerNumber: { type: String, default: 'Not available', index: true },
  callerName: { type: String, default: 'Not provided' },
  status: { type: String, default: 'completed' },
  direction: { type: String, default: 'inbound' },
  durationSeconds: { type: Number, default: 0 },
  startedAt: { type: Date, default: null },
  endedAt: { type: Date, default: null },
  transcript: { type: [transcriptTurnSchema], default: [] },
  summary: { type: String, default: 'Summary is being prepared.' },
  callSuccessful: { type: String, default: 'unknown' },
  recordingUrl: { type: String, default: null },
  agentId: { type: String, default: null },
  agentName: { type: String, default: null },
  source: { type: String, default: 'elevenlabs' },
  lastWebhookAt: { type: Date, default: Date.now }
}, { timestamps: true, minimize: false });

export default mongoose.models.Call || mongoose.model('Call', callSchema);
