import { upsertCall } from '../services/callStore.js';
import { getSummary } from '../services/summaryService.js';

const firstValue = (...values) => values.find((value) => value !== undefined && value !== null && String(value).trim() !== '');

function normalizeTranscript(items = []) {
  if (!Array.isArray(items)) return [];
  return items.map((turn) => ({
    role: firstValue(turn.role, turn.speaker, 'unknown'),
    message: firstValue(turn.message, turn.text, ''),
    timeInCallSecs: Number.isFinite(Number(turn.time_in_call_secs)) ? Number(turn.time_in_call_secs) : null
  })).filter((turn) => turn.message);
}

function extractCallerNumber(data) {
  const metadata = data.metadata || {};
  const phoneCall = metadata.phone_call || metadata.telephony || {};
  const dynamic = data.conversation_initiation_client_data?.dynamic_variables || {};
  const sipBody = metadata.body || {};
  return firstValue(
    phoneCall.from_number, phoneCall.caller_number, phoneCall.from,
    metadata.from_number, metadata.caller_number, metadata.phone_number,
    sipBody.from_number, dynamic.caller_number, dynamic.phone_number,
    'Not available'
  );
}

export async function receiveElevenLabs(req, res, next) {
  try {
    const event = req.elevenLabsEvent;
    const data = event?.data || {};
    const conversationId = data.conversation_id;
    if (!conversationId) return res.status(400).json({ success: false, message: 'Missing data.conversation_id' });

    if (event.type === 'post_call_transcription') {
      const transcript = normalizeTranscript(data.transcript);
      const metadata = data.metadata || {};
      const duration = Number(metadata.call_duration_secs || 0);
      const start = Number(metadata.start_time_unix_secs || 0);
      const call = await upsertCall({ conversationId }, {
        conversationId,
        callerNumber: extractCallerNumber(data),
        callerName: firstValue(data.conversation_initiation_client_data?.dynamic_variables?.caller_name, 'Not provided'),
        status: data.status || 'completed',
        direction: 'inbound',
        durationSeconds: duration,
        startedAt: start ? new Date(start * 1000) : null,
        endedAt: start && duration ? new Date((start + duration) * 1000) : new Date(),
        transcript,
        summary: getSummary(data.analysis, transcript),
        callSuccessful: data.analysis?.call_successful || 'unknown',
        agentId: data.agent_id || null,
        agentName: data.agent_name || null,
        source: 'elevenlabs'
      });
      return res.status(200).json({ success: true, saved: true, callId: call._id });
    }

    if (event.type === 'call_initiation_failure') {
      const call = await upsertCall({ conversationId }, {
        conversationId, status: data.failure_reason || 'failed',
        callerNumber: extractCallerNumber(data), summary: `Call could not be completed: ${data.failure_reason || 'unknown reason'}`,
        source: 'elevenlabs'
      });
      return res.status(200).json({ success: true, saved: true, callId: call._id });
    }

    // Audio event is intentionally acknowledged. Transcript event is the primary record for the demo.
    return res.status(200).json({ success: true, received: event.type || 'unknown_event' });
  } catch (error) { next(error); }
}

export async function receiveExotel(req, res, next) {
  try {
    const body = req.body || {};
    const callSid = firstValue(body.CallSid, body.call_sid, body.Sid, body.sid);
    if (!callSid) return res.status(200).json({ success: true, ignored: true, message: 'No CallSid in callback' });

    const status = String(firstValue(body.Status, body.status, 'completed')).toLowerCase();
    const callerNumber = firstValue(body.From, body.from, body.Caller, body.caller, 'Not available');
    const duration = Number(firstValue(body.ConversationDuration, body.Duration, body.duration, 0)) || 0;
    const recordingUrl = firstValue(body.RecordingUrl, body.recording_url, null);
    const startValue = firstValue(body.StartTime, body.DateCreated, null);
    const endValue = firstValue(body.EndTime, body.DateUpdated, null);
    const call = await upsertCall({ exotelCallSid: String(callSid), callerNumber }, {
      exotelCallSid: String(callSid), callerNumber, status,
      direction: String(firstValue(body.Direction, 'inbound')).toLowerCase(),
      durationSeconds: duration,
      startedAt: startValue ? new Date(startValue) : null,
      endedAt: endValue ? new Date(endValue) : new Date(),
      recordingUrl: recordingUrl || null,
      source: 'exotel'
    });
    res.status(200).json({ success: true, saved: true, callId: call._id });
  } catch (error) { next(error); }
}
