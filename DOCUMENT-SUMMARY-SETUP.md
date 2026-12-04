# CIVIQ AI — Document Upload & Summary Setup

## Supported files
- Text-based PDF, DOCX, TXT and MD (maximum 10 MB).
- Scanned/image-only PDFs are not yet OCR-enabled; those need OCR integration.

## Backend setup
From the `backend` folder run:

```bash
npm install
```

Add these values to `backend/.env` (keep this file private):

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash
FRONTEND_ORIGIN=http://127.0.0.1:5500,http://localhost:5500
```

Restart backend:

```bash
npm start
```

The API endpoint is `POST /api/documents/summarize` with multipart fields `document` and optional `language` (`Hindi`, `English`, `Hinglish`).

## Frontend
Open the site using your existing local static server. By default the upload UI calls `http://localhost:5000/api`. After Render deployment, set `window.CIVIQ_API_BASE` to your Render backend API base URL before `app.js` loads, e.g. `https://YOUR-SERVICE.onrender.com/api`. Also add your Vercel domain to the backend `FRONTEND_ORIGIN` environment variable.

## Privacy
Uploaded file bytes are processed in memory and are not written to disk or saved in MongoDB by this feature. Document text is sent to the configured Gemini API to create the summary. Avoid uploading sensitive documents unless you have the required user consent and privacy notices.
