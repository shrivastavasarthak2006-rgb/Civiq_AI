import { getCallById, listCalls, createDemoCall } from '../services/callStore.js';

export async function getCalls(req, res, next) {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
    const calls = await listCalls(limit);
    res.json({ success: true, count: calls.length, calls });
  } catch (error) { next(error); }
}

export async function getCall(req, res, next) {
  try {
    const call = await getCallById(req.params.id);
    if (!call) return res.status(404).json({ success: false, message: 'Call not found' });
    res.json({ success: true, call });
  } catch (error) { next(error); }
}

export async function addDemoCall(req, res, next) {
  try {
    if (process.env.NODE_ENV === 'production') return res.status(403).json({ success: false, message: 'Demo endpoint disabled in production' });
    const call = await createDemoCall();
    res.status(201).json({ success: true, message: 'Sample call added. This is not a real phone call.', call });
  } catch (error) { next(error); }
}
