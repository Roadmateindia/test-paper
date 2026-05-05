# TestPrep Platform 🎯

A scalable online test/exam preparation platform for SSC, CDS, CBSE 10th/12th, and more.

## Features
- 📱 Mobile number + OTP authentication
- 🏫 Institute/library association
- 📝 Dynamic test generation (no repeated questions per user)
- ⏱️ Auto-submit timer
- 📊 Instant results & analytics
- 🌐 Web + Mobile (React Native) support

## Tech Stack
| Layer | Technology |
|-------|-----------|
| Web Frontend | React 18 + Vite + Zustand |
| Mobile | React Native + Expo |
| Backend API | Node.js + Express |
| Database | PostgreSQL + Redis |
| OTP Service | Twilio / MSG91 |
| Auth | JWT (access + refresh tokens) |

## Project Structure
```
testprep-platform/
├── backend/          # Express API server
├── web/              # React web app
├── mobile/           # React Native (Expo) app
└── docs/             # Architecture & API docs
```

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 6+

### 1. Backend Setup
```bash
cd backend
cp .env.example .env        # Fill in your credentials
npm install
npm run migrate             # Run DB migrations
npm run seed                # Seed dummy questions
npm run dev
```

### 2. Web Setup
```bash
cd web
npm install
npm run dev
```

### 3. Mobile Setup
```bash
cd mobile
npm install
npx expo start
```

## Environment Variables
See `backend/.env.example` for all required variables.

## API Documentation
See `docs/API.md` for full endpoint reference.

## Database Schema
See `docs/SCHEMA.md` for ER diagram and table definitions.
