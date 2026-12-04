<div align="center">

<img src="https://img.shields.io/badge/CrisisGrid-Emergency%20Dispatch-A3E635?style=for-the-badge&logo=satellite&logoColor=0F1C23" alt="CrisisGrid" />

# CrisisGrid
### AI-Powered Emergency Operations Center (EOC) & Dispatch Platform

[![React](https://img.shields.io/badge/Framework-React%2018-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Build%20Tool-Vite%205-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![PWA](https://img.shields.io/badge/PWA-Installable-A3E635?style=flat-square)](public/manifest.webmanifest)
[![Made with Groq](https://img.shields.io/badge/AI-Groq%20Fast%20Inference-F55036?style=flat-square)](https://groq.com)
[![Supabase](https://img.shields.io/badge/Database-Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![Leaflet](https://img.shields.io/badge/Maps-Leaflet.js-199900?style=flat-square&logo=leaflet&logoColor=white)](https://leafletjs.com)
[![Tailwind CSS](https://img.shields.io/badge/UI-Tailwind%20CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

**Turn raw distress calls into structured rescue missions in seconds.**  
AI triage · Live tactical map · EOC resource fleet · Real-time analytics · Installable PWA
</div>

---

## 📸 Screenshots

### Landing Page (Live Telemetry & 1-Click Demo)
![Homepage](screenshots/homepage.png)

### Operations Center (`/dashboard`)
![Operations Center](screenshots/dashboard.png)

### AI Triage Engine (`/triage`)
![AI Triage Engine](screenshots/triage.png)

### Emergency Resource Management (`/resources`)
![Emergency Resource Management](screenshots/resources.png)

### System Telemetry & Analytics (`/analytics`)
![Analytics](screenshots/analytics.png)

---

## 💡 The Problem

Emergency dispatchers receive raw, unstructured distress calls and must extract location, threat type, severity, and the right response unit under extreme time pressure. **CrisisGrid** uses AI to turn unstructured SOS messages into structured, mapped rescue tickets and coordinates emergency fleet resources in real time.

## ✨ Features

| Module | What it does |
|--------|-------------|
| 🧠 **AI Triage Engine** | Raw distress calls (typed, pasted, or dictated) are processed by Groq (`allam-2-7b` with automatic fallback to `openai/gpt-oss-20b` & `qwen/qwen3.8-27b`) to extract location, GPS, threat type, severity (`L1–L3`), recommended asset, and ETA |
| 🗺️ **Active Grid** | Live Leaflet.js tactical map with color-coded incident markers, 4-stage Kanban dispatch pipeline (`Pending`, `En Route`, `On Scene`, `Resolved`), 5-minute SLA escalation timers, and real-time Supabase sync |
| 🚑 **Emergency Resource Management** | Track ambulances, fire engines, police units, rescue teams, and medical supplies (`Available` / `Deployed` / `Unavailable`), monitor fleet utilization %, assign units directly to incidents, and auto-release them on resolution |
| 📡 **Commander's SitRep** | One-click AI briefing synthesizing all active incidents on the grid into a concise tactical summary |
| 📊 **Analytics** | 24-hour incident timeline, severity breakdown, top threat type, high-risk zone, and pipeline status charts powered by Chart.js |
| ⚡ **Demo Operator & OAuth** | Supports **Google OAuth** via Supabase plus 1-click **Try Live Demo** / **Demo Operator Login** for instant judge & evaluator access |
| 🎙️ **Live Radio & SMS Sim** | Web Speech API voice dictation (`Live Radio`), simulated incoming SMS distress alerts, and **Mass Casualty Sim** multi-incident seeding |
| 📱 **Installable PWA** | Web App Manifest (`manifest.webmanifest`) and Service Worker (`sw.js`) for standalone installation and offline shell caching |

---

## 🛠️ Tech Stack

- **Framework**: React 18 (Hooks, Context, React Router v6)
- **Build Tooling**: Vite 5
- **Styling**: Tailwind CSS 3 (Glassmorphism, responsive desktop sidebar & mobile bottom nav)
- **Database, Auth & Realtime**: Supabase (PostgreSQL + Auth + `postgres_changes` Realtime)
- **AI Triage / SitRep**: Groq API (`allam-2-7b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b` via `src/utils/groqChat.js`)
- **Maps**: Leaflet.js
- **Charts**: Chart.js
- **Voice & Location**: Web Speech API & Web Geolocation API
- **PWA**: `public/manifest.webmanifest` & `public/sw.js`

---

## 🗄️ Database Schema (Supabase)

### `public.tickets`
- `id` (`uuid`, Primary Key)
- `created_at` (`timestamptz`)
- `time_string` (`text`)
- `title`, `location`, `landmark`, `subjects`, `notes`, `threat`, `asset` (`text`)
- `level` (`text`: `'1'`, `'2'`, `'3'`)
- `status` (`text`: `'pending'`, `'en_route'`, `'on_scene'`, `'resolved'`)
- `lat`, `lng` (`double precision`)

### `public.resources`
- `id` (`uuid`, Primary Key)
- `created_at` (`timestamptz`)
- `name`, `type`, `callsign`, `station`, `capacity` (`text`)
- `status` (`text`: `'available'`, `'deployed'`, `'unavailable'`)
- `assigned_ticket_id` (`uuid`, Foreign Key → `public.tickets(id) ON DELETE SET NULL`)

---

## 🚀 Running Locally

### 1. Clone the repository
```bash
git clone https://github.com/immanuel-thomas-j/CrisisGrid.git
cd CrisisGrid
```

### 2. Install dependencies
```bash
npm install
```

### 3. Set up environment variables
Create `env/.env` (or `.env` in the root) and add your Groq API key:
```env
GROQ_API_KEY=gsk_your_groq_api_key_here
```
*(You can also set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_GROQ_API_KEY` in a root `.env` file.)*

### 4. Run the development server
```bash
npm run dev
```
Then open `http://localhost:5173`.

### 5. Production build
```bash
npm run build
npm run preview
```

---

## 📄 License

Distributed under the MIT License.
