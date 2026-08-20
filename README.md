# AI Resume Analyzer

MERN app that scores resumes for ATS compatibility and gives improvement suggestions using OpenAI.

## What it does

- Upload PDF/DOCX resume
- Get ATS score + keyword analysis
- Role-based matching
- History of past uploads
- JWT auth

## Stack

**Frontend:** React + Vite + Tailwind + Zustand  
**Backend:** Node + Express + MongoDB + OpenAI + Cloudinary

## Setup

```bash
git clone https://github.com/23eg112e02-gif/ai-resume-analyzer.git
cd ai-resume-analyzer

# Backend
cd backend
npm install
cp .env.example .env   # fill in your keys
npm start

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Backend runs on :3000, frontend on :5173.

## Env (backend)

```
DB_URL=
PORT=3000
SECRET_KEY=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
OPENAI_API_KEY=
```

## Notes

Built as a full-stack practice project. File upload + AI analysis + auth flow all wired up.
