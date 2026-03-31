# Smart Collaborative Weekly Report Management System

A full-stack production-level web application for educational institutions using the **MERN stack** (MongoDB, Express.js, React.js, Node.js) with **Firebase** integration.

## 🚀 Quick Start

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)
- (Optional) Firebase project for production auth

### 1. Install Dependencies

```bash
# Server
cd server && npm install

# Client
cd client && npm install
```

### 2. Configure Environment

**Server** (`server/.env`):
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/weekly-reports
JWT_SECRET=your_secret_key
CLIENT_URL=http://localhost:5173
```

**Client** (`client/.env`):
```
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
# Add Firebase config for production auth
```

### 3. Start MongoDB
Make sure MongoDB is running locally, or update `MONGODB_URI` to your Atlas connection string.

### 4. Run the Application

**Terminal 1 — Server:**
```bash
cd server
npm run dev
```

**Terminal 2 — Client:**
```bash
cd client
npm run dev
```

### 5. First Login (Dev Mode)
1. Open http://localhost:5173
2. Click **"🚀 Seed Admin & Login"** on the login page
3. You're logged in as Admin!

### 6. Create First Week
1. Go to **Week Management** in the sidebar
2. Click **"+ Create Week"**, fill details and save
3. Start adding entries across all 17 sections!

---

## 🏗️ Architecture

```
/
├── client/           # React + Vite frontend
│   └── src/
│       ├── config/   # sections.js (17 sections config)
│       ├── contexts/ # AuthContext, NotificationContext
│       ├── pages/    # Dashboard, SectionPage, Analytics, etc.
│       ├── services/ # api.js (axios), socket.js
│       └── components/ # Layout, NotificationDrawer
│
└── server/           # Node.js + Express backend
    ├── models/       # User, Week, Entry, Notification
    ├── routes/       # auth, weeks, entries, reports, analytics, users
    ├── middleware/   # auth.js (Firebase + JWT fallback)
    └── socket/       # socketHandlers.js
```

## ✨ Features

| Feature | Description |
|---------|-------------|
| **17 Report Sections** | Dynamic form-based entry for all institutional reporting needs |
| **Role-Based Access** | Admin, Coordinator, Faculty with granular permissions |
| **Real-time Collaboration** | Socket.io for live updates across multiple users |
| **Typing Indicators** | See who's editing a section in real-time |
| **Version Control** | Full edit history with rollback capability |
| **Smart Alerts** | Missing sections and rejected entries highlighted |
| **Analytics Dashboard** | Charts for section completion, faculty contributions |
| **PDF Generation** | Puppeteer-based automated PDF export |
| **Autofill** | Smart suggestions based on previous entries |
| **Firebase Auth** | Google login + JWT fallback for development |

## 🔑 User Roles

| Role | Permissions |
|------|-------------|
| **Admin** | Full access: create weeks, manage users, generate reports |
| **Coordinator** | Review/approve entries, generate reports, view analytics |
| **Faculty** | Add/edit own entries in any section |

## 📊 17 Report Sections
1. General Points
2. Faculty Joined / Relieved
3. Faculty Achievements
4. Student Achievements
5. Department Achievements
6. Faculty Events
7. Student Events
8. Non-Technical Events
9. Industry Visits
10. Hackathons & Events Participation
11. Faculty Certifications
12. Faculty Visits
13. Patents
14. VEDIC Programs
15. Placements
16. MoUs
17. Skill Development Programs
