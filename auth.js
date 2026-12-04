(() => {
  'use strict';
  const API_BASE = window.CIVIQ_API_BASE || 'https://civiq-ai-viia.onrender.com/api';
  const $ = (id) => document.getElementById(id);
  const emailStep = $('emailStep');
  const otpStep = $('otpStep');
  let currentEmail = '';
  let currentPhone = '';

  function showMessage(target, message, type = '') {
    target.textContent = message;
    target.className = `auth-message ${type}`.trim();
    target.classList.remove('hidden');
  }
  function setBusy(button, busy, label) {
    button.disabled = busy;
    button.textContent = busy ? 'Please wait…' : label;
  }

  $('sendOtpForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = $('email').value.trim().toLowerCase();
    const phoneNumber = $('phone').value.trim();
    const button = $('sendOtpBtn');
    const message = $('sendMessage');
    message.classList.add('hidden');
    currentEmail = email;
    currentPhone = phoneNumber;
    setBusy(button, true, 'Send email OTP');
    try {
      const response = await fetch(`${API_BASE}/api/auth/send-otp`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, phoneNumber })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not send OTP.');
      $('otpDescription').textContent = `We sent a 6-digit code to ${email}. Check your inbox and spam folder.`;
      emailStep.classList.add('hidden');
      otpStep.classList.remove('hidden');
      $('otp').focus();
    } catch (error) {
      showMessage(message, error.message || 'Backend se connect nahi ho pa raha. Check that the backend is running.', 'error');
    } finally { setBusy(button, false, 'Send email OTP'); }
  });

  $('verifyOtpForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = $('verifyOtpBtn');
    const message = $('verifyMessage');
    message.classList.add('hidden');
    setBusy(button, true, 'Verify & continue');
    try {
      const response = await fetch(`${API_BASE}/api/auth/verify-otp`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: currentEmail, otp: $('otp').value.trim() })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'OTP verification failed.');
      localStorage.setItem('civiq-auth-token', data.token);
      localStorage.setItem('civiq-user', JSON.stringify(data.user));
      window.location.href = 'account.html';
    } catch (error) {
      showMessage(message, error.message || 'Verification failed. Please try again.', 'error');
    } finally { setBusy(button, false, 'Verify & continue'); }
  });

  $('changeDetails').addEventListener('click', (event) => {
    event.preventDefault();
    otpStep.classList.add('hidden');
    emailStep.classList.remove('hidden');
    $('otp').value = '';
    $('email').value = currentEmail;
    $('phone').value = currentPhone;
  });
})();
