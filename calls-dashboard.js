(() => {
  const API = 'http://localhost:5000/api';
  const $ = (selector) => document.querySelector(selector);
  const body = $('#callsBody');
  const statusText = $('#statusText');
  const dialog = $('#detailDialog');
  let callsCache = [];
  const esc = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const dateText = (value) => value ? new Date(value).toLocaleString('en-IN', { dateStyle:'medium', timeStyle:'short' }) : '—';
  const durationText = (seconds = 0) => `${Math.floor(seconds / 60)}m ${Math.max(0, seconds % 60)}s`;

  async function loadCalls() {
    try {
      const response = await fetch(`${API}/calls?limit=100`);
      if (!response.ok) throw new Error(`Backend returned ${response.status}`);
      const payload = await response.json();
      callsCache = payload.calls || [];
      statusText.textContent = `Connected · ${callsCache.length} record(s) loaded`;
      render();
    } catch (error) {
      statusText.textContent = 'Backend not connected · Start backend on port 5000';
      body.innerHTML = `<tr><td colspan="6" class="empty">Cannot reach backend. Open the backend terminal and run <b>npm run dev</b>.</td></tr>`;
      $('#emptyState').hidden = true;
      $('#totalCalls').textContent = '—'; $('#completedCalls').textContent = '—'; $('#totalMinutes').textContent = '—';
    }
  }

  function render() {
    const completed = callsCache.filter((call) => ['completed','done','success'].includes(String(call.status).toLowerCase())).length;
    const minutes = Math.round(callsCache.reduce((sum, call) => sum + (Number(call.durationSeconds) || 0), 0) / 60);
    $('#totalCalls').textContent = callsCache.length;
    $('#completedCalls').textContent = completed;
    $('#totalMinutes').textContent = minutes;
    $('#emptyState').hidden = callsCache.length > 0;
    if (!callsCache.length) {
      body.innerHTML = '<tr><td colspan="6" class="empty">No call records found.</td></tr>';
      return;
    }
    body.innerHTML = callsCache.map((call, index) => `
      <tr>
        <td><strong>${esc(call.callerName && call.callerName !== 'Not provided' ? call.callerName : call.callerNumber || 'Unknown caller')}</strong><small>${esc(call.callerNumber || 'Number unavailable')}</small></td>
        <td>${esc(dateText(call.startedAt || call.createdAt))}</td>
        <td>${esc(durationText(Number(call.durationSeconds) || 0))}</td>
        <td><span class="status ${esc(String(call.status || 'unknown').toLowerCase())}">${esc(call.status || 'unknown')}</span></td>
        <td><span class="source">${esc(call.source || 'call')}</span></td>
        <td><button class="view-btn" data-index="${index}">View details</button></td>
      </tr>`).join('');
    body.querySelectorAll('.view-btn').forEach((button) => button.addEventListener('click', () => showDetails(callsCache[Number(button.dataset.index)])));
  }

  function showDetails(call) {
    $('#detailTitle').textContent = call.callerName && call.callerName !== 'Not provided' ? call.callerName : (call.callerNumber || 'Caller conversation');
    $('#detailMeta').innerHTML = [
      `Number: ${esc(call.callerNumber || 'Not available')}`,
      `Date: ${esc(dateText(call.startedAt || call.createdAt))}`,
      `Duration: ${esc(durationText(Number(call.durationSeconds) || 0))}`,
      `Status: ${esc(call.status || 'unknown')}`
    ].map((item) => `<span>${item}</span>`).join('');
    $('#detailSummary').textContent = call.summary || 'No summary was provided for this call.';
    const turns = Array.isArray(call.transcript) ? call.transcript : [];
    $('#detailTranscript').innerHTML = turns.length ? turns.map((turn) => `
      <article class="turn ${String(turn.role).toLowerCase() === 'agent' ? 'agent' : 'user'}">
        <div class="turn-head">${esc(turn.role || 'speaker')}${turn.timeInCallSecs != null ? ` · ${esc(turn.timeInCallSecs)} sec` : ''}</div>
        <p>${esc(turn.message || '')}</p>
      </article>`).join('') : '<p class="empty">Transcript is not available yet.</p>';
    const recording = $('#recordingLink');
    if (call.recordingUrl) { recording.href = call.recordingUrl; recording.hidden = false; }
    else { recording.hidden = true; recording.removeAttribute('href'); }
    dialog.showModal();
  }

  $('#refreshBtn').addEventListener('click', loadCalls);
  $('#sampleBtn').addEventListener('click', async () => {
    const button = $('#sampleBtn'); button.disabled = true;
    try {
      const response = await fetch(`${API}/calls/demo`, { method:'POST' });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Could not add sample');
      await loadCalls();
      statusText.textContent = 'Sample call added · This is not a real phone call';
    } catch (error) { statusText.textContent = error.message; }
    finally { button.disabled = false; }
  });
  $('#closeDialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  loadCalls();
  setInterval(loadCalls, 15000);
})();
