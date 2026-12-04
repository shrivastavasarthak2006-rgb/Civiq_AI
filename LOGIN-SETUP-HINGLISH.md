# CIVIQ AI Login Setup (Email OTP)

## What is included
- Login button added beside the existing helpline button on `index.html`.
- `login.html` asks for email and phone number.
- Backend sends a real 6-digit OTP by email using Gmail SMTP/Nodemailer.
- OTP expires in 5 minutes and is limited to 5 verification attempts.
- After successful email verification, a user record is created and the user is redirected to `account.html`.
- Phone number is saved but is NOT SMS-verified. Do not use it to reveal private call history until SMS verification is implemented.
- User records use MongoDB when `MONGODB_URI` is configured; otherwise they are stored in `backend/data/users.json` for local demo use.

## 1. Preserve your existing backend/.env
The source ZIP intentionally does not include `.env` or `node_modules`. Before replacing/updating your project, keep a copy of your existing `backend/.env` because it may contain your existing webhook credentials.

## 2. Install the email library
Open PowerShell in the project folder:

```powershell
cd backend
npm install nodemailer
```

## 3. Configure Gmail SMTP
Use your Gmail account as the sender. In Google Account:
1. Enable 2-Step Verification.
2. Open App Passwords and create an App Password.
3. Copy the generated password (remove spaces) — do not use your normal Gmail password.

Add these lines to the existing `backend/.env` (keep all existing Exotel/ElevenLabs/MongoDB settings):

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_EMAIL=yourgmail@gmail.com
SMTP_APP_PASSWORD=your-16-character-google-app-password
SMTP_FROM=CIVIQ AI <yourgmail@gmail.com>
AUTH_TOKEN_SECRET=paste-a-long-random-secret-here
```

Generate a strong secret in PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the generated value into `AUTH_TOKEN_SECRET`. Never share `.env`, the App Password, or this secret.

## 4. Start backend and website
Terminal 1:

```powershell
cd backend
npm run dev
```

Terminal 2: run the project root using VS Code Live Server (normally `http://127.0.0.1:5500`) and open `index.html`.

Click Login. Enter an email address you can access and a phone number. The OTP should arrive in that inbox (also check Spam). Verify it to open `account.html`.

## 5. Important current limitations
- OTP is stored in backend memory; restarting the backend invalidates outstanding OTPs.
- This is a first demo login implementation. For production, use a persistent OTP store, stricter rate limiting, secure cookie sessions, and SMS phone verification.
- Personal dashboard cards are in place. Call-history matching, user-scoped call access, PDF history, and report history are the next implementation phase.
- Existing `/api/calls` endpoints are still the existing call-dashboard/admin endpoints. Do not expose that page as a public user portal; user-specific call history must be implemented with authenticated, phone-verified access.
