# Document Summarizer (PDF, PowerPoint & Notes)

A starter full-stack app with a **FastAPI** backend and **React + Vite** frontend.

## Features
- Upload PDF, PPTX, TXT, and Markdown files.
- Extract PDF text with PyMuPDF (`fitz`) and PowerPoint text with `python-pptx`.
- Summarize extracted content with an LLM (OpenAI API).
- Ask questions about the uploaded document in an interactive chat.
- Includes a Vercel configuration for the frontend.

> This is a starter project. Large documents are truncated to a configurable character limit before being sent to the LLM. Add authentication, storage, rate limiting, and stronger file scanning before public deployment.

## Project structure

```text
document_summarizer_app/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   └── main.py
│   ├── .env
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── style.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── vercel.json
└── .gitignore
```

## 1. Backend setup (VS Code terminal)

```bash
cd backend
python -m venv .venv
```

Activate the environment:

- Windows PowerShell: `.venv\\Scripts\\Activate.ps1`
- Windows CMD: `.venv\\Scripts\\activate.bat`
- macOS/Linux: `source .venv/bin/activate`

Install dependencies:

```bash
pip install -r requirements.txt
```

Open `backend/.env` and add your own API key. The included file contains a blank placeholder; it does not contain a working key.

Run the API:

```bash
uvicorn app.main:app --reload
```

Backend URL: `http://127.0.0.1:8000`  
API docs: `http://127.0.0.1:8000/docs`

## 2. Frontend setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

The Vite development server proxies `/api` requests to FastAPI at `http://127.0.0.1:8000`.

## 3. LLM configuration

Set `OPENAI_API_KEY` in `backend/.env`. Optionally set `OPENAI_MODEL` (default: `gpt-4o-mini`).

Never commit `.env`, paste API keys into source code, or share them in screenshots. If you do not configure a key, uploads and extraction still work, but summary and Q&A endpoints return a clear configuration error.

## 4. Vercel deployment note

The included `vercel.json` configures the Vite frontend build. Deploying the FastAPI backend separately is recommended (for example, to a Python hosting service), then set the frontend's `VITE_API_BASE_URL` to that deployed API URL in Vercel project environment variables.

The Vercel frontend config alone does **not** deploy the FastAPI backend.

## Supported input types
- `.pdf`
- `.pptx`
- `.txt`
- `.md`

Legacy `.ppt` files are not supported; save them as `.pptx` first.
