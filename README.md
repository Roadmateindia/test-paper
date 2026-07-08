# TestPrep Platform 🎯

A collaborative AI-powered exam preparation platform with spaced repetition, peer-generated papers, and study groups. Built for serious exam aspirants (RAS, UPSC, SSC, and more).

---

## 🌐 Live URLs

| Service | URL |
|---|---|
| **Web App** | https://d8cqnwbsy5c1v.cloudfront.net |
| **Backend API** | https://k6pwa58hka.execute-api.ap-south-1.amazonaws.com |
| **Mobile (Expo Go)** | Login as `ravindrarajnota` on Expo Go → Projects → TestPrep |
| **EAS Dashboard** | https://expo.dev/accounts/ravindrarajnota/projects/testprep |
| **Admin Panel** | https://d8cqnwbsy5c1v.cloudfront.net/admin |

---

## 🔑 Test Login Credentials

| Role | Mobile | OTP |
|---|---|---|
| Admin | `9828544444` | `123456` |
| Admin | `9828544446` | `123456` |
| User | `8000332984` | `123456` |
| User | `9111111111` | `123456` |

> OTP is always `123456` in development mode. Real SMS provider can be configured via `MSG91_AUTH_KEY` or Twilio env vars.

---

## ✨ Features

### Core Test Engine
- 📱 Mobile number + OTP authentication
- 🏫 Institute / library association
- 📝 Dynamic test generation (no repeated questions per user)
- ⏱️ Auto-submit timer with full question navigation
- 📊 Instant results with correct/incorrect review and explanations
- 📅 Test history with pagination and filters

### Collaborative Learning (New)
- 👥 **Study Groups** — Create groups, share invite codes, invite peers
- 📖 **Daily Study Log** — Log topics studied with subject, time, and notes
- 🔄 **Spaced Repetition** — Auto-schedules revision reminders at 7, 30, and 90 days
- 📋 **Peer Papers** — Create MCQ papers on your topic; auto-assigned to all group members
- 🎯 **Paper Solving** — Timed solving with score, review, and explanations
- 🏆 **Leaderboard** — Group XP leaderboard with streaks and levels

### Gamification
- ⚡ XP for every action (study log +10, create paper +20, solve +15)
- 🔥 Study streaks with auto-tracking
- 🏅 Badges (First Step, 7-Day Master, Problem Solver, Knowledge Champion, etc.)
- 📈 Levels 1–10 based on cumulative XP

### Admin Panel
- Users, questions (CRUD), categories, subjects, institutes
- View all tests taken across all users
- Dashboard with live stats

### Question Banks
| Exam | Subjects | Questions |
|---|---|---|
| **RAS / RPSC** | History of Raj, Geography of Raj, Art & Culture, Polity, Economy, Science, Reasoning, Hindi, Indian History, Current Affairs | 150 |
| **SSC CGL** | English, Maths, GK, Reasoning | ~120 |
| **SSC CHSL** | English, Maths, GK, Reasoning | ~120 |
| **UPSC** | General Studies, General Ability, Essay | ~60 |
| **CDS** | English, Maths, GK | ~60 |
| **10th CBSE** | Maths, Science, English, Hindi, Social Science | ~60 |
| **12th CBSE** | Maths, Physics, Chemistry, Biology, English | ~60 |

---

## 🧪 How to Test the Full Flow

### Step 1 — Normal Test (existing)
1. Login with `9828544444` → OTP `123456`
2. Select **RAS / RPSC** category → complete profile
3. Dashboard → Create Test → select subject → solve → see results

### Step 2 — Study Groups & Peer Papers
1. Login with User A (`9828544444`) → go to **Groups** → Create Group → copy invite code
2. Login with User B (`8000332984`) in another browser/device → **Groups** → Join → paste code
3. As User A → **Study Log** → log "Fundamental Rights" (Polity) → assign to the group
4. As User A → **Papers → Create Paper** → add 5 questions on the topic → Publish
5. As User B → **Papers → Assigned to Me** → Solve the paper → see score

### Step 3 — Revision
1. After logging a study topic, go to **Revision**
2. Upcoming tab shows scheduled revisions at +7, +30, +90 days
3. Daily cron (7 AM IST) automatically moves them to "Due" and sends a notification
4. Click "Revise Now" to re-test yourself on the same paper

### Step 4 — Admin Panel
1. Login with `9828544444` → click **⚙️ Admin** in navbar
2. Navigate Questions → add/edit questions for any exam
3. Navigate Users → see all registered accounts
4. Navigate Tests → see every test attempt with scores

---

## 🏗️ Architecture

```
testprep-platform/
├── backend/              # Express API → AWS Lambda (Serverless)
│   ├── src/
│   │   ├── app.js        # Express config + route mounts
│   │   ├── lambda.js     # Serverless handler (auto-inits DB tables)
│   │   ├── cron.js       # Daily revision scheduler (7 AM IST)
│   │   ├── config/
│   │   │   ├── database.js    # MySQL pool
│   │   │   ├── redis.js       # MySQL-backed cache (OTP, active tests)
│   │   │   └── initDb.js      # Auto-creates new tables on cold start
│   │   ├── services/     # groupService, studyLogService, peerPaperService,
│   │   │                 # revisionService, notificationService, gamificationService
│   │   ├── routes/       # groups, studyLogs, peerPapers, revision, notifications
│   │   └── seeds/
│   │       └── ras_seed.js    # RAS data seed (run once)
│   └── serverless.yml    # AWS Lambda + EventBridge cron config
│
├── web/                  # React 18 + Vite → S3 + CloudFront
│   └── src/
│       ├── pages/        # Dashboard, Groups, GroupDetail, StudyLog,
│       │                 # PeerPapers, PeerPaperSolve, Revision, History
│       ├── components/   # Navbar (with notifications bell)
│       └── utils/api.js  # All API calls
│
└── mobile/               # React Native + Expo → EAS Update
    ├── App.js            # Navigation (6 bottom tabs + stack screens)
    └── src/screens/      # All 12 screens
```

### Tech Stack
| Layer | Technology |
|---|---|
| Web Frontend | React 18 + Vite + Zustand + React Router v6 |
| Mobile | React Native + Expo SDK 54 + React Navigation |
| Backend | Node.js + Express wrapped by `serverless-http` |
| Database | MySQL 8 (remote) |
| Cache / Sessions | MySQL `lambda_cache` table (Redis replacement) |
| Auth | JWT access (7d) + refresh (30d) tokens |
| Hosting — API | AWS Lambda + API Gateway HTTP API (ap-south-1) |
| Hosting — Web | AWS S3 + CloudFront |
| Hosting — Mobile | EAS Update (Expo Go compatible) |
| Scheduled Jobs | AWS EventBridge cron (daily at 7 AM IST) |

---

## 🚀 Local Development

### Prerequisites
- Node.js 20+
- MySQL 8 (remote DB credentials already in `.env`)

### Backend
```bash
cd backend
npm install
npm run dev          # starts on http://localhost:5000
```

### Web
```bash
cd web
npm install
npm run dev          # starts on http://localhost:5173
```

### Mobile
```bash
cd mobile
npm install
npx expo start       # scan QR with Expo Go
```

### Seed RAS Data (already done on production)
```bash
cd backend
node src/seeds/ras_seed.js
```

---

## 🔧 Environment Variables (backend/.env)

```env
NODE_ENV=development
DB_HOST=<mysql-host>
DB_PORT=3306
DB_NAME=<db-name>
DB_USER=<db-user>
DB_PASSWORD=<db-password>
JWT_SECRET=<secret>
JWT_REFRESH_SECRET=<secret>
OTP_EXPIRY_MINUTES=10
# SMS (leave blank for dev mode — OTP is always 123456)
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=
MSG91_AUTH_KEY=
```

---

## 📡 Key API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/send-otp` | Request OTP |
| POST | `/api/auth/verify-otp` | Login / register |
| GET | `/api/groups` | My study groups |
| POST | `/api/groups` | Create group |
| POST | `/api/groups/join` | Join via invite code |
| GET | `/api/groups/:id` | Group details + members + feed |
| POST | `/api/study-logs` | Log a study session |
| GET | `/api/study-logs` | My study history |
| POST | `/api/papers` | Create peer paper |
| GET | `/api/papers/assigned` | Papers assigned to me |
| POST | `/api/papers/assignments/:id/start` | Start solving |
| POST | `/api/papers/attempts/:id/submit` | Submit answers |
| GET | `/api/revision` | Pending revision schedule |
| POST | `/api/revision/:id/start` | Start revision attempt |
| GET | `/api/notifications` | My notifications |
| GET | `/api/health` | Health check |

---

## 🗓️ Deployment

### Deploy Backend (Lambda)
```bash
cd backend
npx serverless deploy --stage dev
```

### Deploy Web (S3 + CloudFront)
```bash
cd web
npm run build
aws s3 sync dist s3://testprep-web-1778391150 --delete
aws cloudfront create-invalidation --distribution-id E2ZPGLCLARU88N --paths "/*"
```

### Deploy Mobile (EAS Update)
```bash
cd mobile
CI=1 eas update --branch preview --message "your message"
```

---

## 🛤️ Roadmap

- [ ] AI question generation (Claude API — requires `ANTHROPIC_API_KEY`)
- [ ] Real SMS OTP (configure MSG91 or Twilio)
- [ ] Push notifications (Expo Push Notifications)
- [ ] PDF upload for AI to generate questions from notes
- [ ] Custom domain for web app
- [ ] RDS Proxy for production-scale Lambda connections
