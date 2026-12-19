# AI Resume Analyzer

MERN app that scores resumes for ATS compatibility and gives improvement suggestions using OpenAI.

## Features

- Upload PDF / DOCX resume
- Real ATS score + keyword analysis
- Role-based matching
- Resume history
- JWT auth with httpOnly cookies
- Account lockout after failed logins
- Rate limiting on login and upload
- Helmet security headers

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
npm run dev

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
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

## Notes

- Login locks the account for 30 min after 5 failed attempts
- Cookies become secure automatically when NODE_ENV=production
- Set FRONTEND_URL to your deployed frontend domain in production
