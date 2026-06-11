# BillBuddy — Smart Expense Splitter

A full-stack MERN application for splitting expenses in groups with multi-currency support, settlement tracking, and visual spending analytics.

## Table of Contents

- [Tech Stack](#tech-stack)
- [Features](#features)
- [Pages & Routes](#pages--routes)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Screenshots](#screenshots)
- [Note](#note)


## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, React Router, Motion, Font Awesome, Axios  
- **Backend:** Node.js, Express, Mongoose, MongoDB  
- **Auth & Security:** JWT (httpOnly cookies), bcryptjs, CORS  
- **Testing:** Jest

## Features

- **JWT Authentication** — Signup/Login/Logout with httpOnly cookies, bcrypt password hashing, 7-day token expiry, auto-redirect on 401
- **Group Management** — Create groups, invite members by email, remove members (creator-only), view member list with admin badges
- **Expense Splitting** — Equal & unequal split types across 12 categories (Food, Travel, Rent, Shopping, etc.)
- **Multi-Currency** — Full INR, USD, EUR, GBP support with currency symbols throughout the UI
- **Balance Calculations** — Real-time per-person balance engine that accounts for both expenses and settlements, with settlement-adjusted net views per expense
- **Settlement Tracking** — Record payments between members, view settlement history, simplified settlement suggestions
- **My Balances Page** — Aggregated cross-group view showing per-expense status (owed/owing/balanced), settlements involving you, and simplified settlement recommendations
- **Charts & Analytics** — Custom SVG pie chart for category breakdown, monthly/yearly spending trend bars with adjustable time ranges
- **Dark Theme UI** — Glassmorphism design, smooth animations (Motion), card skeletons, responsive mobile sidebar, toast notifications
- **API Security** — Rate limiting, CORS with credentials, JWT auth middleware on all protected routes

## Pages & Routes

- **`/`**** — LandingPage: Hero with preview card & CTA
- **`/auth`** — AuthPage: Signup / Login toggle
- **`/dashboard/groups`** — GroupsPage: List groups, create new group
- **`/dashboard/groups/:groupId`** — GroupDetailPage: Expenses, balances, settlements, charts, members
- **`/dashboard/my-balances`** — MyBalancesPage: Cross-group balance overview

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)

### 1. Clone and install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Environment variables

```bash
cp backend/.env_example backend/.env
```

Edit `backend/.env`:

```
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_random_256bit_secret
PORT=3000
```

### 3. Run

```bash
# Backend (from backend/)
npm run dev

# Frontend (from frontend/)
npm run dev
```

Open `http://localhost:5173` in your browser.

### 4. Run tests

```bash
cd backend
npm test
```


## Project Structure

```
├── backend/
│   ├── server.js                     # Entry point
│   ├── src/
│   │   ├── app.js                    # Express config, routes, middleware
│   │   ├── db/db.js                  # MongoDB connection
│   │   ├── models/
│   │   │   ├── user.model.js         # User schema
│   │   │   ├── group.model.js        # Group schema
│   │   │   ├── expense.model.js      # Expense schema (equal/unequal split)
│   │   │   └── settlement.model.js   # Settlement schema
│   │   ├── controllers/
│   │   │   ├── auth.controller.js    # signup, login, logout, getMe
│   │   │   ├── group.controller.js   # CRUD, add/remove member
│   │   │   ├── expense.controller.js # CRUD, balances, charts
│   │   │   └── settlement.controller.js # settle up, get settlements
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── group.routes.js
│   │   │   ├── expense.routes.js
│   │   │   └── settlement.routes.js
│   │   ├── middlewares/
│   │   │   └── auth.middleware.js    # JWT verification
│   │   └── utils/
│   │       ├── calculateBalance.js   # Balance computation engine
│   │       └── currency.js           # Currency normalization
│   └── .env_example
├── frontend/
│   ├── src/
│   │   ├── main.jsx                  # React entry point
│   │   ├── App.jsx                   # Router config
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx       # Marketing hero
│   │   │   ├── AuthPage.jsx          # Signup/Login form
│   │   │   ├── Dashboard.jsx         # Layout with sidebar + outlet
│   │   │   ├── GroupsPage.jsx        # Group listing & creation
│   │   │   ├── GroupDetailPage.jsx   # Full group expense management
│   │   │   └── MyBalances.jsx        # Cross-group balance overview
│   │   ├── components/
│   │   │   ├── ui/                   # Reusable: Button, Badge, GlassCard, PreviewCard
│   │   │   └── dashboard/            # Modals, charts, lists, sidebar, cards
│   │   ├── context/
│   │   │   ├── AuthContext.jsx       # Context definition
│   │   │   ├── AuthProvider.jsx      # Auth state & API integration
│   │   │   ├── useAuth.js           # Auth context hook
│   │   │   ├── ToastContext.jsx      # Toast notifications
│   │   │   └── useToast.js          # Toast hook
│   │   ├── services/
│   │   │   ├── api.js                # Axios instance with 401 interceptor
│   │   │   ├── auth.js               # Auth API calls
│   │   │   ├── groups.js             # Groups API calls
│   │   │   ├── expenses.js           # Expenses API calls
│   │   │   └── settlements.js        # Settlements API calls
│   │   └── utils/
│   │       ├── currency.js           # Currency symbols & formatting
│   │       ├── categoryIcons.js      # Font Awesome icon/color map
│   │       └── settlementCalculations.js # Settlement-adjusted balance logic
│   ├── index.html
│   ├── vite.config.js                # Vite config with API proxy
│   ├── tailwind.config.js            # Tailwind theme + custom animations
│   └── postcss.config.js
└── README.md
```

## Screenshots

<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/42260bba-0303-48ad-943b-0cb54781f51d" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/b186c32c-0428-483c-bf45-53fdc2f8b0d3" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/8b5589ef-d943-4476-b3af-ca80d32774d0" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/2d7aaa6e-2b42-435c-b130-99224c0d84ac" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/4167c25b-bbc7-4237-94e5-70578e1f6984" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/7d52d389-83b6-4d56-a47e-bf5b64606b3b" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/96637f90-9f9e-49c6-93d0-4771e6870212" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/cdabb9e5-7484-418e-9126-12f312feb694" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/aea5baf4-b126-46d2-97bb-7a41778d932a" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/190778cd-0787-4dec-9385-f710b9da45e3" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/e3394e3c-3f1d-469c-9264-d8382e82b4f2" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/f011c89d-cbf1-4482-9cdb-ecf91ef87864" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/b419fcd2-780d-421b-a3a6-d19d7666ad6c" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/bbabbd7a-9a40-4618-af04-df7a64c736df" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/3eeae93f-a548-4e21-9bb5-4da2c61da28c" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/f26ea24c-a657-46ac-9d84-a2dbe1087e16" />
<img width="1920" height="1080" alt="Image" src="https://github.com/user-attachments/assets/dbfbe3d0-fa3a-42fd-8089-0d1f77fc00f8" />

## Note

Built this as part of my MERN stack journey — putting together everything from auth flows and REST APIs to state management and responsive UI. There is always a room to grow, something new to learn and improve upon, so I will keep refining this as I go. If you have any feedback or just want to connect, feel free to reach out.