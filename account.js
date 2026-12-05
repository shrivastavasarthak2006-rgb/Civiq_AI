(() => {
  const API_BASE = (window.CIVIQ_API_BASE || 'https://civiq-ai-viia.onrender.com').replace(/\/$/, '');
  const token = localStorage.getItem('civiq-auth-token');
  if (!token) { window.location.replace('login.html'); return; }
  const $ = (id) => document.getElementById(id);
  const logout = () => { localStorage.removeItem('civiq-auth-token'); localStorage.removeItem('civiq-user'); window.location.href = 'login.html'; };
  $('logoutBtn').addEventListener('click', logout);

  (async () => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        $('welcomeName').textContent = `Login check failed (${response.status}): ${data.message || 'unknown error'}`;
        return;
      }
      const user = data.user;
      $('welcomeName').textContent = `Welcome, ${user.name}!`;
      $('profileEmail').textContent = `Email: ${user.email}`;
      $('profilePhone').textContent = `Phone: ${user.phoneNumber}`;
      localStorage.setItem('civiq-user', JSON.stringify(user));
    } catch (error) {
      console.error('ME fetch failed:', error);
      $('welcomeName').textContent = `Backend se connect nahi hua: ${error.message}`;
    }
  })();

  /* ---------- Flags rendering (Red / Yellow / Green) ---------- */
  const FLAG_STYLES = {
    red:    { label: 'Red Flags · Khatra',          color: '#dc2626', bg: 'rgba(220,38,38,.09)',  icon: '⚠' },
    yellow: { label: 'Yellow Flags · Dhyan dein',   color: '#b45309', bg: 'rgba(245,158,11,.12)', icon: '!' },
    green:  { label: 'Green Flags · Surakshit',     color: '#15803d', bg: 'rgba(22,163,74,.10)',  icon: '✓' }
  };
  const LEVEL_TEXT = { high: 'High Risk · Kathin Khatra', medium: 'Medium Risk · Savdhaan', low: 'Low Risk · Surakshit' };
  const LEVEL_COLOR = { high: '#dc2626', medium: '#b45309', low: '#15803d' };

  function el(tag, styles = {}, text) {
    const node = document.createElement(tag);
    Object.assign(node.style, styles);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function flagCard(kind, items) {
    const s = FLAG_STYLES[kind];
    const card = el('section', { background: s.bg, borderLeft: `4px solid ${s.color}`, borderRadius: '12px', padding: '14px 16px', margin: '12px 0' });
    const head = el('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: '700', color: s.color, marginBottom: '8px' });
    head.appendChild(el('span', {}, `${s.icon} ${s.label}`));
    head.appendChild(el('span', { fontSize: '12px', fontWeight: '600' }, `${items.length} found`));
    card.appendChild(head);
    if (!items.length) {
      card.appendChild(el('p', { margin: '0', opacity: '.75', fontSize: '14px' }, 'Is document mein koi point nahi mila.'));
      return card;
    }
    const list = el('ul', { margin: '0', paddingLeft: '20px', lineHeight: '1.55' });
    items.forEach((item) => list.appendChild(el('li', { margin: '4px 0' }, item)));
    card.appendChild(list);
    return card;
  }

  function plainList(title, items) {
    const wrap = el('section', { margin: '16px 0 0' });
    wrap.appendChild(el('h4', { margin: '0 0 6px', fontSize: '15px' }, title));
    const list = el('ul', { margin: '0', paddingLeft: '20px', lineHeight: '1.55' });
    items.forEach((item) => list.appendChild(el('li', { margin: '3px 0' }, item)));
    wrap.appendChild(list);
    return wrap;
  }

  function renderAnalysis(container, a) {
    container.replaceChildren();
    container.style.whiteSpace = 'normal';

    const top = el('div', { display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', margin: '4px 0 10px' });
    const score = el('div', { fontSize: '34px', fontWeight: '800', color: LEVEL_COLOR[a.riskLevel] || '#334155' }, `${a.riskScore}`);
    const scoreWrap = el('div', {});
    scoreWrap.appendChild(score);
    scoreWrap.appendChild(el('div', { fontSize: '12px', opacity: '.7' }, 'RISK SCORE / 100'));
    top.appendChild(scoreWrap);
    top.appendChild(el('span', { background: LEVEL_COLOR[a.riskLevel] || '#334155', color: '#fff', padding: '6px 12px', borderRadius: '999px', fontWeight: '700', fontSize: '13px' }, LEVEL_TEXT[a.riskLevel] || a.riskLevel));
    container.appendChild(top);

    if (a.overview) container.appendChild(el('p', { margin: '0 0 8px', lineHeight: '1.6' }, a.overview));

    container.appendChild(flagCard('red', a.redFlags));
    container.appendChild(flagCard('yellow', a.yellowFlags));
    container.appendChild(flagCard('green', a.greenFlags));

    if (a.keyDetails.length) container.appendChild(plainList('Important dates, amounts aur deadlines', a.keyDetails));
    if (a.nextSteps.length) container.appendChild(plainList('Ab kya karein? (Agle kadam)', a.nextSteps));
  }

  /* ---------- Upload & summary ---------- */
  const fileInput = $('accountDocumentFile');
  const form = $('documentUploadForm');
  const submit = $('documentSubmit');
  const message = $('documentMessage');
  const result = $('accountDocumentResult');
  let latestSummary = '';
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    $('accountFileName').textContent = file ? file.name : 'Choose a document';
    message.textContent = '';
    result.classList.add('hidden');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const file = fileInput.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      message.textContent = 'File 10 MB se chhoti honi chahiye.';
      message.className = 'document-message error';
      return;
    }
    const body = new FormData();
    body.append('document', file);
    body.append('language', $('documentLanguage').value);
    submit.disabled = true;
    submit.textContent = 'Reading document…';
    message.textContent = 'Document read ho raha hai aur AI flags aur summary prepare kar raha hai. Please wait.';
    message.className = 'document-message';
    result.classList.add('hidden');
    try {
      const response = await fetch(`${API_BASE}/api/documents/summarize`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) { message.textContent = 'Session expire ho gaya. Dobara login karein.'; message.className = 'document-message error'; return; }
      if (!response.ok || !data.success) throw new Error(data.message || 'Document summary generate nahi ho paayi.');
      latestSummary = data.summary || '';
      $('accountResultTitle').textContent = (data.analysis && data.analysis.title) || data.fileName || file.name;
      const box = $('accountDocumentSummary');
      if (data.analysis) renderAnalysis(box, data.analysis);
      else box.textContent = latestSummary;
      result.classList.remove('hidden');
      message.textContent = data.demoFallback ? 'Demo report dikhayi gayi (AI service busy thi).' : 'Summary ready! Aapka document process ho gaya.';
      message.className = 'document-message success';
    } catch (error) {
      message.textContent = error.message || 'Backend se connect nahi ho pa raha.';
      message.className = 'document-message error';
    } finally {
      submit.disabled = false;
      submit.textContent = 'Generate AI Summary →';
    }
  });

  $('copyAccountSummary').addEventListener('click', async () => {
    if (!latestSummary) return;
    try { await navigator.clipboard.writeText(latestSummary); $('copyAccountSummary').textContent = 'Copied ✓'; }
    catch { message.textContent = 'Copy nahi hua. Summary select karke copy karein.'; }
  });
  $('downloadAccountSummary').addEventListener('click', () => {
    if (!latestSummary) return;
    const blob = new Blob([latestSummary], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'CIVIQ-AI-Document-Summary.txt';
    link.click();
    URL.revokeObjectURL(url);
  });
})();