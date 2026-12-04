# CIVIQ AI — Call Backend (Demo Setup)

Ye package tumhare existing `index.html`, `app.js`, `data.js`, `styles.css` ko replace nahi karta. Isme backend aur alag call-history dashboard diya hai.

## 1) Folder copy karo

`backend` folder ko apne existing `CIVIQ-AI` project folder ke andar copy karo. `calls-dashboard.html`, `calls-dashboard.js`, `calls-dashboard.css` bhi project root mein copy karo.

Expected structure:

```text
CIVIQ-AI/
  index.html
  app.js
  data.js
  styles.css
  calls-dashboard.html
  calls-dashboard.js
  calls-dashboard.css
  backend/
    server.js
    package.json
    .env.example
    config/db.js
    models/Call.js
    routes/callRoutes.js
    routes/webhookRoutes.js
    controllers/callController.js
    controllers/webhookController.js
    services/callStore.js
    services/summaryService.js
    data/
```

## 2) Backend start karo

VS Code terminal mein:

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run dev
```

Agar PowerShell mein `Copy-Item` issue de, `.env.example` ko manually copy karke `.env` naam de do.

MongoDB URI abhi blank reh sakti hai. Is case mein demo calls `backend/data/calls.json` mein save hongi. MongoDB Atlas ready ho to `.env` mein `MONGODB_URI` paste kar dena, phir backend restart karna.

Check:

`http://localhost:5000/api/health`

## 3) Dashboard open karo

Live Server se `calls-dashboard.html` open karo. Backend terminal running rehna chahiye.

`Add sample call` button sirf UI/database pipeline test karne ke liye hai. Ye real phone call nahi hai. Actual incoming call test karne ke liye apne Exotel number se call karna hoga.

## 4) ElevenLabs post-call webhook

Local machine par webhook internet se reachable hona chahiye. Cloudflare Quick Tunnel use karo:

```powershell
cloudflared tunnel --url http://localhost:5000
```

Terminal jo `https://....trycloudflare.com` URL de, usko copy karo.

ElevenLabs Workspace Settings → Webhooks → create/select webhook:
- Webhook URL: `https://YOUR-TUNNEL.trycloudflare.com/api/webhooks/elevenlabs`
- Event: `post_call_transcription` / transcript
- HMAC secret ko backend `.env` ke `ELEVENLABS_WEBHOOK_SECRET` mein paste karo.

`.env` save karne ke baad backend restart karo. Signed webhook verification is enabled when the secret is present. Local unsigned mode sirf initial testing ke liye hai; production mein secret required rakho.

## 5) Exotel callback (call status/recording)

Callback URL:

`https://YOUR-TUNNEL.trycloudflare.com/api/webhooks/exotel`

Optional security token set karna ho to `.env` mein `EXOTEL_WEBHOOK_TOKEN` set karo aur callback URL mein `?token=YOUR_TOKEN` add karo.

Exotel callback ko tumhare current incoming Voicebot Flow / applet mein jahan supported ho wahan configure karo. Exotel ke flow-based setup mein post-Voicebot Passthru bhi use ho sakta hai. Callback payload mein `CallSid`, `Status`, `From`, `Duration`/`ConversationDuration`, `RecordingUrl` aaye to backend save karega.

IMPORTANT: Agar tumhara current Exotel Flow already ElevenLabs agent se connected hai, use abhi change mat karna. Pehle post-call ElevenLabs webhook test karo. Exotel callback configuration account/flow ke hisaab se alag ho sakti hai.

## 6) APIs

- `GET http://localhost:5000/api/health`
- `GET http://localhost:5000/api/calls`
- `GET http://localhost:5000/api/calls/:id`
- `POST http://localhost:5000/api/webhooks/elevenlabs`
- `POST http://localhost:5000/api/webhooks/exotel`
- `POST http://localhost:5000/api/calls/demo` (development only)

## 7) Demo limitations / important

- ElevenLabs post-call transcription webhook provides transcript and its `analysis.transcript_summary`; the backend stores those fields.
- Caller number is saved if the telephony metadata/dynamic variables include it. If ElevenLabs does not pass it, Exotel callback can separately save it; matching both providers may need a shared call reference or matching caller number.
- Recording URL is saved only if Exotel recording is enabled and sends `RecordingUrl` in the callback. This backend does not create call recordings itself.
- `calls-dashboard.html` is a separate call-log view; the original CIVIQ document-analysis mock UI remains unchanged.
- Before a public demo, test one real call end-to-end. A webhook being configured does not by itself prove Exotel-to-ElevenLabs audio routing is working.

## 8) Local webhook test (real call ki zarurat nahi)

Backend run karte hue second PowerShell terminal mein:

```powershell
cd tests
.\test-elevenlabs-webhook.ps1
```

Isse ek sample transcript + summary backend ko POST hogi. Phir `calls-dashboard.html` refresh karo. Yeh webhook pipeline test hai, actual phone call nahi.

Exotel callback parser ko test karne ke liye:

```powershell
.\test-exotel-webhook.ps1
```

## 9) Kal ka real-call demo checklist

1. Backend terminal running (`npm run dev`).
2. `calls-dashboard.html` Live Server par open.
3. Cloudflare Quick Tunnel running on port 5000.
4. ElevenLabs webhook URL tunnel ke saath configured, event `post_call_transcription` enabled.
5. HMAC secret `.env` mein paste karke backend restart.
6. Exotel ka existing incoming Voicebot flow/agent connection active.
7. Apne phone se Exotel number par call karo, agent se 2–3 queries poochho, phir call end karo.
8. ElevenLabs webhook delivery successful check karo; dashboard refresh/auto-refresh mein transcript aur summary verify karo.

Note: Exotel call-status/recording callback aur ElevenLabs transcript webhook do separate events ho sakte hain. Agar caller number dono providers ke callback mein alag-alag aata hai, un records ko automatically same call mein join karne ke liye provider se shared call ID/dynamic variable mapping chahiye ho sakti hai. Transcript/summary record ElevenLabs conversation ID se save hota hai.
