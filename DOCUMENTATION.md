# Cloude MERN User Management System — Technical Documentation

> **Version:** 1.0.0  
> **Last Updated:** 2026-02-20  
> **Stack:** MongoDB · Express.js · React 19 · Node.js

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Architecture Diagram](#2-architecture-diagram)
3. [API Endpoint Table](#3-api-endpoint-table)
4. [Request / Response Examples](#4-request--response-examples)
5. [Validation Rules](#5-validation-rules)
6. [Error Handling Strategy](#6-error-handling-strategy)
7. [Security Considerations](#7-security-considerations)
8. [Deployment Steps](#8-deployment-steps)
9. [Known Limitations](#9-known-limitations)

---

## 1. System Overview

The **Cloude MERN User Management System** is a full-stack CRUD application for managing user records. It follows the **MVC (Model–View–Controller)** pattern on the backend and a **component-based architecture** on the frontend.

### Backend Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Runtime | Node.js | ≥18 | JavaScript runtime |
| Framework | Express.js | 4.21 | HTTP server and routing |
| Database | MongoDB Atlas | 7.x+ | Document database (cloud) |
| ODM | Mongoose | 8.10 | Schema validation, querying |
| Validation | express-validator | 7.2 | Input sanitisation and validation |
| Security Headers | helmet | 8.1 | HTTP security headers (CSP, HSTS, etc.) |
| Rate Limiting | express-rate-limit | 8.2 | Request throttling per IP |
| NoSQL Injection | express-mongo-sanitize | 2.2 | Strips `$` operators from input |
| Param Pollution | hpp | 0.2 | Prevents duplicate query-param abuse |
| Config | dotenv | 16.4 | Environment variable management |

### Frontend Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| UI Library | React | 19.2 | Component-based SPA |
| Build Tool | Vite | 7.3 | Dev server and bundler |
| HTTP Client | Axios | 1.13 | API communication |
| Notifications | react-toastify | 11.0 | Toast messages (success/error) |

### Folder Structure

```
mern-cloude/
├── backend/
│   ├── config/
│   │   └── db.js                  # MongoDB connection (timeouts, graceful shutdown)
│   ├── controllers/
│   │   └── userController.js      # CRUD business logic
│   ├── middleware/
│   │   ├── errorHandler.js        # Centralized error middleware
│   │   └── validate.js            # express-validator rules
│   ├── models/
│   │   └── User.js                # Mongoose schema + unique index
│   ├── routes/
│   │   └── userRoutes.js          # RESTful route definitions
│   ├── utils/
│   │   └── AppError.js            # Custom error class
│   ├── postman/
│   │   └── User_Management_API.postman_collection.json
│   ├── .env                       # Environment variables (never committed)
│   ├── .gitignore
│   ├── package.json
│   └── server.js                  # Express app entry point
│
└── frontend/
    ├── src/
    │   ├── api/
    │   │   └── userApi.js          # Axios instance + error extractor
    │   ├── components/
    │   │   ├── UserForm.jsx        # Create/Edit form with validation
    │   │   └── UserTable.jsx       # Users table with actions
    │   ├── App.jsx                 # Root component (state management)
    │   └── App.css                 # Global styles (dark theme)
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## 2. Architecture Diagram

### 2.1 High-Level Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│                          USER (Browser)                              │
│                                                                      │
│   React 19  +  Vite  +  Axios  +  react-toastify                    │
│   (SPA — Single Page Application)                                    │
└────────────────────────────┬─────────────────────────────────────────┘
                             │
                             │  HTTP / JSON  (Port 5173 --> 5000)
                             │
                             ▼
┌──────────────────────────────────────────────────────────────────────┐
│                     API SERVER (Express.js)                          │
│                                                                      │
│   ┌────────────┐   ┌──────────────┐   ┌──────────────┐              │
│   │  Security  │──>│  Validation  │──>│  Controller  │              │
│   │  Middleware │   │  Middleware   │   │  (CRUD)      │              │
│   │            │   │              │   │              │              │
│   │  • Helmet  │   │ • Sanitise   │   │ • Create     │              │
│   │  • CORS    │   │ • Validate   │   │ • Read       │              │
│   │  • Rate    │   │ • Escape     │   │ • Update     │              │
│   │    Limit   │   │ • Normalize  │   │ • Delete     │              │
│   └────────────┘   └──────────────┘   └──────┬───────┘              │
│                                              │                      │
│                         Error Handler <── errors                     │
│                         (Centralized)                                │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                               │  Mongoose ODM
                               │
                               ▼
                  ┌──────────────────────────┐
                  │     MongoDB Atlas         │
                  │                          │
                  │   Collection: users      │
                  │   Index: email (unique)   │
                  └──────────────────────────┘
```

> **Three-Tier Architecture:**
> **Presentation** (React SPA) → **Application** (Express API + Middleware) → **Data** (MongoDB Atlas)

### 2.2 Detailed Component Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                         │
│                                                                 │
│  ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────────┐  │
│  │ App.jsx  │──>│ UserForm │   │UserTable │   │react-toastify│  │
│  │ (State)  │   │(Create/  │   │(List/    │   │(Notification)│  │
│  │          │<──│ Edit)    │   │ Delete)  │   │              │  │
│  └────┬─────┘   └──────────┘   └──────────┘   └──────────────┘  │
│       │                                                         │
│  ┌────▼──────────────────────────────────────┐                  │
│  │  userApi.js (Axios — baseURL: /api)       │                  │
│  │  ├── extractErrorMessage() for error UX   │                  │
│  │  └── 10s timeout                          │                  │
│  └────┬──────────────────────────────────────┘                  │
└───────┼─────────────────────────────────────────────────────────┘
        │ HTTP (JSON)
        ▼
┌───────────────────────────────────────────────────────────────┐
│                    SERVER (Express.js :5000)                  │
│                                                               │
│  ┌──────────────── Middleware Pipeline ─────────────────────┐ │
│  │                                                          │ │
│  │  helmet()           → HTTP security headers              │ │
│  │  cors(whitelist)    → Origin restriction                 │ │
│  │  rateLimit(100/15m) → Request throttling                 │ │
│  │  json({limit:10kb}) → Body size cap                      │ │
│  │  mongoSanitize()    → Strip NoSQL operators              │ │
│  │  hpp()              → Parameter pollution guard          │ │
│  │                                                          │ │
│  └──────────────────────┬───────────────────────────────────┘ │
│                         ▼                                     │
│  ┌─────────────────────────────────────────────┐              │
│  │  Routes: /api/users                         │              │
│  │  ├── idParamValidation (isMongoId)          │              │
│  │  ├── userValidationRules (trim/escape/regex)│              │
│  │  └── validate (422 on failure)              │              │
│  └──────────────┬──────────────────────────────┘              │
│                 ▼                                             │
│  ┌──────────────────────────────┐   ┌──────────────────────┐  │
│  │  userController.js           │──>│  User.js (Mongoose)  │  │
│  │  ├── Mass-assignment guard   │   │  ├── unique email    │  │
│  │  ├── .lean() for GETs        │   │  ├── schema rules    │  │
│  │  └── next(error) delegation  │   │  └── toJSON transform│  │
│  └──────────────────────────────┘   └──────────┬───────────┘  │
│                                                │              │
│  ┌──────────────────────────────┐              │              │
│  │ errorHandler.js (centralized)│<─────────  errors           │
│  │  ├── CastError   → 400       │                             │
│  │  ├── 11000       → 409       │                             │
│  │  ├── Validation  → 400       │                             │
│  │  └── AppError    → custom    │                             │
│  └──────────────────────────────┘                             │
└───────────────────────┬───────────────────────────────────────┘
                        │ Mongoose
                        ▼
              ┌──────────────────┐
              │  MongoDB Atlas   │
              │  (Cloud Cluster) │
              │  ├── users       │
              │  └── email index │
              └──────────────────┘
```

### Data Flow Summary

1. **User interaction** → React form fires Axios request
2. **Middleware pipeline** → Security → Validation → Sanitisation
3. **Controller** → Business logic, duplicate checks, DB operations
4. **Mongoose** → Schema validation → MongoDB query
5. **Response** → JSON `{ success, message, data }` → React state update → UI re-render + toast

---

## 3. API Endpoint Table

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description | Auth | Validation | Success | Error Codes |
|--------|----------|-------------|------|------------|---------|-------------|
| `GET` | `/users` | List all users (newest first) | None | — | `200` | `500` |
| `GET` | `/users/:id` | Get single user by ID | None | `isMongoId` | `200` | `404`, `422` |
| `POST` | `/users` | Create new user | None | Full body validation | `201` | `409`, `422` |
| `PUT` | `/users/:id` | Update user by ID | None | `isMongoId` + body | `200` | `404`, `409`, `422` |
| `DELETE` | `/users/:id` | Delete user by ID | None | `isMongoId` | `200` | `404`, `422` |
| `GET` | `/` | Health check | None | — | `200` | — |

### Unified Response Format

All responses follow this structure:

```json
{
  "success": true | false,
  "message": "Human-readable message",
  "data": { ... } | [ ... ],
  "count": 5,                          // Only on GET /users
  "errors": [{ "field": "", "message": "" }]  // Only on validation failure
}
```

---

## 4. Request / Response Examples

### 4.1 Create User — `POST /api/users`

**Request:**
```json
{
  "fullname": "John",
  "lastname": "Doe",
  "age": 28,
  "email": "john.doe@example.com",
  "phone": "+1-234-567-8900"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "_id": "65f1a2b3c4d5e6f7890abcde",
    "fullname": "John",
    "lastname": "Doe",
    "age": 28,
    "email": "john.doe@example.com",
    "phone": "+1-234-567-8900",
    "createdAt": "2026-02-20T08:00:00.000Z",
    "updatedAt": "2026-02-20T08:00:00.000Z",
    "id": "65f1a2b3c4d5e6f7890abcde"
  }
}
```

### 4.2 Get All Users — `GET /api/users`

**Response (200 OK):**
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "_id": "65f1a2b3c4d5e6f7890abcde",
      "fullname": "John",
      "lastname": "Doe",
      "age": 28,
      "email": "john.doe@example.com",
      "phone": "+1-234-567-8900",
      "createdAt": "2026-02-20T08:00:00.000Z",
      "updatedAt": "2026-02-20T08:00:00.000Z"
    }
  ]
}
```

### 4.3 Validation Error — `POST /api/users` (Invalid Data)

**Request:**
```json
{
  "fullname": "J",
  "email": "not-an-email",
  "age": 200
}
```

**Response (422 Unprocessable Entity):**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "fullname", "message": "Full name must be between 2 and 50 characters" },
    { "field": "lastname", "message": "Last name is required" },
    { "field": "age", "message": "Age must be a number between 1 and 150" },
    { "field": "email", "message": "Please enter a valid email address" },
    { "field": "phone", "message": "Phone number is required" }
  ]
}
```

### 4.4 Duplicate Email — `POST /api/users`

**Response (409 Conflict):**
```json
{
  "success": false,
  "message": "A user with this email already exists"
}
```

### 4.5 Invalid ID — `GET /api/users/bad-id`

**Response (422 Unprocessable Entity):**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "id", "message": "Invalid resource ID format" }
  ]
}
```

### 4.6 User Not Found — `GET /api/users/64a1b2c3d4e5f67890abcdef`

**Response (404 Not Found):**
```json
{
  "success": false,
  "status": "fail",
  "message": "User not found"
}
```

---

## 5. Validation Rules

### 5.1 Middleware Validation (express-validator)

| Field | Type | Required | Rules | Sanitisation |
|-------|------|----------|-------|-------------|
| `fullname` | String | ✅ | 2–50 chars, only `[a-zA-Z\s'-]` | `trim()`, `escape()` |
| `lastname` | String | ✅ | 2–50 chars, only `[a-zA-Z\s'-]` | `trim()`, `escape()` |
| `age` | Integer | ✅ | 1–150, must be integer | `toInt()` |
| `email` | String | ✅ | RFC 5322 (`isEmail()`) | `trim()`, `normalizeEmail()` |
| `phone` | String | ✅ | Regex: `^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{3,15}$` | `trim()`, `escape()` |
| `:id` (param) | String | ✅ | Must be valid MongoDB ObjectId (`isMongoId()`) | — |

### 5.2 Schema Validation (Mongoose — Defence in Depth)

| Field | Mongoose Rule | Error Message |
|-------|---------------|---------------|
| `fullname` | `required`, `minlength: 2`, `maxlength: 50` | "Full name is required" |
| `lastname` | `required`, `minlength: 2`, `maxlength: 50` | "Last name is required" |
| `age` | `required`, `min: 1`, `max: 150` | "Age must be at least 1" |
| `email` | `required`, `unique`, `regex match` | "Please enter a valid email address" |
| `phone` | `required`, `regex match` | "Please enter a valid phone number" |

### 5.3 Frontend Validation (React)

- **On blur:** Field validated and error shown only after user leaves the input
- **On submit:** All fields re-validated; form blocked if any errors
- **During submit:** All inputs disabled; button shows spinner
- **Empty form:** Submit button disabled when all fields are empty

---

## 6. Error Handling Strategy

### 6.1 Three-Layer Defence

```
Layer 1: express-validator middleware (validate.js)
   ↓ fails → 422 with field-level errors

Layer 2: Controller logic (userController.js)
   ↓ fails → AppError thrown with statusCode → next(error)

Layer 3: Mongoose schema validation (User.js)
   ↓ fails → Mongoose ValidationError → caught by errorHandler.js
```

### 6.2 Centralized Error Handler

`middleware/errorHandler.js` is the **last middleware** in the pipeline. It catches all thrown errors and maps them:

| Error Type | Source | HTTP Code | Response |
|---|---|---|---|
| `AppError` (operational) | Controller | Custom (404, 409, etc.) | `{ success: false, message }` |
| `CastError` | Mongoose | 400 | `"Invalid {path}: {value}"` |
| Duplicate Key (11000) | MongoDB | 409 | `"Duplicate value for '{field}'"` |
| `ValidationError` | Mongoose | 400 | `{ message, errors[] }` |
| Unknown / Programming | Any | 500 | `"Something went wrong"` |

### 6.3 Security Rules

- **Stack traces** — exposed only when `NODE_ENV=development`
- **Operational vs Programming errors** — only operational error messages reach the client
- **Unhandled rejections** — `process.on('unhandledRejection')` triggers graceful shutdown
- **Uncaught exceptions** — `process.on('uncaughtException')` logs and exits immediately

### 6.4 Frontend Error Flow

1. Axios request fails → `extractErrorMessage()` parses server response
2. Server field errors (if any) → mapped to form inputs as inline errors
3. General error message → displayed via `react-toastify` toast
4. Network failure → "Cannot reach the server" message with Retry button

---

## 7. Security Considerations

### 7.1 Middleware Security Stack

| # | Middleware | OWASP Coverage | Configuration |
|---|-----------|---------------|---------------|
| 1 | **Helmet** | A5 (Security Misconfiguration) | CSP, X-Frame-Options, HSTS, nosniff |
| 2 | **CORS** | — | Origin whitelist via `CORS_ORIGIN` env var |
| 3 | **Rate Limiter** | A4 (Insecure Design) | 100 requests / 15 min per IP |
| 4 | **Body Size Limit** | — | 10 KB max JSON payload |
| 5 | **mongo-sanitize** | A3 (Injection) | Strips `$gt`, `$ne`, etc. from inputs |
| 6 | **HPP** | — | Resolves duplicate query parameters |
| 7 | **express-validator** | A3 (Injection), A7 (XSS) | `escape()`, `trim()`, regex whitelisting |

### 7.2 Application-Level Security

| Measure | Implementation |
|---------|---------------|
| **Mass Assignment Protection** | Only `{ fullname, lastname, age, email, phone }` destructured from `req.body` |
| **XSS Prevention** | `escape()` converts `<`, `>`, `&`, `'`, `"` to HTML entities |
| **NoSQL Injection** | `mongoSanitize()` + `strictQuery: true` in Mongoose |
| **Duplicate Email** | DB-level `unique` index + app-level `findOne()` check |
| **Graceful Shutdown** | `SIGINT`/`SIGTERM` handlers close DB and HTTP server |
| **Credential Safety** | `.env` in `.gitignore`; error logs never expose connection URI |
| **Strict Query** | `mongoose.set('strictQuery', true)` rejects unknown filter fields |
| **Production Error Hiding** | Stack traces stripped in production responses |

### 7.3 Environment Variables

| Variable | Purpose | Default |
|----------|---------|---------|
| `PORT` | Server port | `5000` |
| `NODE_ENV` | Environment mode | `development` |
| `MONGO_URI` | MongoDB connection string | — (required) |
| `CORS_ORIGIN` | Allowed frontend origins (comma-separated) | `http://localhost:3000` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window in ms | `900000` (15 min) |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window per IP | `100` |

---

## 8. Deployment Steps

### 8.1 Prerequisites

- Node.js ≥ 18.x
- npm ≥ 9.x
- MongoDB Atlas account (or local MongoDB 7.x+)
- Git

### 8.2 Backend Setup

```bash
# 1. Clone and navigate
git clone <repository-url>
cd mern-cloude/backend

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your values:
#   MONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/<db>
#   NODE_ENV=production
#   CORS_ORIGIN=https://your-frontend-domain.com

# 4. Start the server
npm start              # Production
npm run dev            # Development (with nodemon hot-reload)
```

### 8.3 Frontend Setup

```bash
cd mern-cloude/frontend

# 1. Install dependencies
npm install

# 2. Update API base URL (in src/api/userApi.js)
#    Change baseURL to your production backend URL

# 3. Development
npm run dev            # Starts Vite dev server at http://localhost:5173

# 4. Production build
npm run build          # Outputs to dist/
npm run preview        # Preview production build locally
```

### 8.4 Production Deployment Checklist

| # | Task | Notes |
|---|------|-------|
| 1 | Set `NODE_ENV=production` | Disables stack traces, enforces CORS |
| 2 | Set `CORS_ORIGIN` to real domain | e.g. `https://app.example.com` |
| 3 | Use strong MongoDB credentials | Rotate periodically; use IAM where possible |
| 4 | Serve frontend from CDN/static host | Vercel, Netlify, or Nginx |
| 5 | Run backend behind reverse proxy | Nginx or cloud load balancer for HTTPS |
| 6 | Enable HTTPS | Required for HSTS and secure cookies |
| 7 | Set rate limits appropriately | Adjust based on expected traffic |
| 8 | Monitor with logging service | e.g. Winston + CloudWatch, Datadog |

---

## 9. Known Limitations

| # | Limitation | Impact | Mitigation Path |
|---|-----------|--------|-----------------|
| 1 | **No authentication/authorization** | All endpoints are public; anyone can CRUD users | Add JWT or session-based auth |
| 2 | **No pagination** | `GET /users` returns all records; performance degrades at scale | Add `?page=1&limit=20` query params |
| 3 | **No search/filter** | Cannot search users by name or email via API | Add query-based filtering |
| 4 | **Single collection** | Only `users` collection; no relationships | Extend schema as needed |
| 5 | **No file uploads** | No profile pictures or document attachments | Add Multer + cloud storage |
| 6 | **No logging framework** | Uses `console.log/error` only | Integrate Winston or Pino |
| 7 | **No automated tests** | No unit or integration tests | Add Jest + Supertest for API tests |
| 8 | **No CI/CD pipeline** | Manual deployment only | Add GitHub Actions or similar |
| 9 | **Frontend state is client-only** | No state management library; prop drilling | Add Context API or Zustand for scale |
| 10 | **Rate limiting is per-IP** | Can be bypassed with distributed attacks or proxies | Add Redis-backed rate limiting |
| 11 | **No input debouncing** | Rapid form submissions possible despite UI guards | Add lodash.debounce on submit |
| 12 | **Hardcoded API URL** | Frontend `baseURL` is hardcoded in source | Move to `.env` / Vite env variable |

---

*Generated for the Cloude MERN User Management System. For questions, refer to the inline `// SECURITY:` comments throughout the codebase.*
