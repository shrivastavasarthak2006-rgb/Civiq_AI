(() => {
  const API_BASE = (window.CIVIQ_API_BASE || 'https://civiq-ai-viia.onrender.com').replace(/\/$/, '');
  const token = localStorage.getItem('civiq-auth-token');
  if (!token) { window.location.replace('login.html'); return; }
  const $ = (id) => document.getElementById(id);
  const logout = () => { localStorage.removeItem('civiq-auth-token'); localStorage.removeItem('civiq-user'); window.location.href = 'login.html'; };
  $('logoutBtn').addEventListener('click', logout);

  // Profile load: ab error par seedha logout nahi hota, reason screen par dikhta hai
  (async () => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json().catch(() => ({}));
      console.log('ME status:', response.status, data);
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
    message.textContent = 'Document read ho raha hai aur AI summary prepare kar raha hai. Please wait.';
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
      $('accountResultTitle').textContent = data.fileName || file.name;
      $('accountDocumentSummary').textContent = latestSummary;
      result.classList.remove('hidden');
      message.textContent = data.demoFallback ? 'Demo summary dikhayi gayi (AI service busy thi).' : 'Summary ready! Aapka document process ho gaya.';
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