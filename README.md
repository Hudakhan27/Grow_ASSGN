# Grow_ASSGN

A full-stack CSV lead importer that parses a spreadsheet, sends the rows to a backend service, and uses AI mapping to turn messy CSV data into CRM-ready lead records.

## Features

- Drag-and-drop CSV upload in a polished Next.js UI
- Local CSV preview before import
- Backend parsing and batch processing with fallback mapping
- AI-assisted normalization for CRM fields such as name, email, phone, company, status, and notes
- Results summary for imported and skipped rows

## Tech Stack

- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: Express, TypeScript, multer, csv-parse, OpenAI

## Setup

1. Install frontend dependencies
   - `cd frontend && npm install`
2. Install backend dependencies
   - `cd backend && npm install`
3. Configure environment variables
   - Copy `backend/.env.example` to `backend/.env`
   - Add your OpenAI API key to `OPENAI_API_KEY`
4. Start the backend
   - `cd backend && npm run dev`
5. Start the frontend
   - `cd frontend && npm run dev`

The frontend will connect to the backend at `http://localhost:5000` by default.

## Deployment

### 1. Deploy the backend

- Deploy the `backend` folder to a Node host such as Render, Railway, or Fly.io.
- Set the following environment variables in the host:
  - `OPENAI_API_KEY`
  - `PORT=5000`
- Confirm the backend responds at `https://your-backend-host.com/health`.

### 2. Deploy the frontend

- Deploy the `frontend` folder to Vercel, Netlify, or another static/Next.js host.
- Set the environment variable:
  - `NEXT_PUBLIC_API_URL=https://your-backend-host.com`
- If you use `frontend/.env`, update `NEXT_PUBLIC_API_URL` to your live backend URL.

## Render deployment (optional)

You can also deploy both services on Render using the included `render.yaml` manifest. It defines a backend and a frontend Docker service and is ready to import from the repo.

- Backend service root: `backend`
- Frontend service root: `frontend`
- The frontend Dockerfile will build the Next.js app and run it with `npm run start`.
- Set `OPENAI_API_KEY` in Render as a secret for the backend.

## Verification

- Frontend build: `cd frontend && npm run build`
- Backend build: `cd backend && npm run build`
- Backend tests: `cd backend && npm test`
