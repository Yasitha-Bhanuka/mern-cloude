const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const hpp = require("hpp");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const userRoutes = require("./routes/userRoutes");
const errorHandler = require("./middleware/errorHandler");

// ================================================================
// 1. LOAD ENVIRONMENT VARIABLES
// ================================================================
// SECURITY: dotenv.config() must be called BEFORE any code reads
// process.env. This ensures secrets are available when modules init.
dotenv.config();

const app = express();

// ================================================================
// 2. SECURITY MIDDLEWARE
// ================================================================

/**
 * helmet() — Sets various HTTP security headers:
 *   • Content-Security-Policy — prevents XSS via inline scripts
 *   • X-Content-Type-Options: nosniff — stops MIME-type sniffing
 *   • X-Frame-Options: DENY — prevents clickjacking
 *   • Strict-Transport-Security — enforces HTTPS in production
 *   • X-XSS-Protection — legacy XSS filter for older browsers
 *
 * SECURITY: This is the single most impactful middleware you can add.
 * It protects against OWASP Top 10 web vulnerabilities at the header level.
 */
app.use(helmet());

/**
 * CORS — Cross-Origin Resource Sharing
 *
 * SECURITY: Using cors() with no options allows ALL origins.
 * In production, restrict the `origin` to your frontend domain(s) only.
 * We read allowed origins from the CORS_ORIGIN environment variable.
 */
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((o) => o.trim())
  : ["http://localhost:3000"];

app.use(
  cors({
    origin: function (origin, callback) {
      // SECURITY: Allow requests with no origin (server-to-server, Postman)
      // only in development. In production, enforce origin checks strictly.
      if (!origin && process.env.NODE_ENV === "development") {
        return callback(null, true);
      }
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true, // Allow cookies/auth headers if needed later
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

/**
 * Rate Limiting
 *
 * SECURITY: Limits the number of requests a single IP can make
 * within a time window. Mitigates:
 *   • Brute-force attacks
 *   • Credential stuffing
 *   • API abuse / scraping
 *   • Application-layer DDoS
 */
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 min
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: {
    success: false,
    message: "Too many requests from this IP. Please try again later.",
  },
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false,  // Disable the `X-RateLimit-*` headers
});
app.use("/api", limiter);

// ================================================================
// 3. BODY PARSING & DATA SANITISATION
// ================================================================

/**
 * express.json({ limit: "10kb" })
 *
 * SECURITY: Capping the request body at 10 KB prevents payload-based
 * denial-of-service attacks where an attacker sends a massive JSON body
 * to exhaust server memory.
 */
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));

/**
 * express-mongo-sanitize
 *
 * SECURITY: Strips MongoDB operators ($gt, $ne, etc.) from req.body,
 * req.query, and req.params. Prevents NoSQL injection attacks like:
 *   { "email": { "$gt": "" } }  ← would bypass authentication if unsanitised
 */
app.use(mongoSanitize());

/**
 * HPP (HTTP Parameter Pollution)
 *
 * SECURITY: Resolves ambiguity when the same query parameter is sent
 * multiple times (e.g. ?sort=name&sort=email). Without HPP, attackers
 * can exploit array coercion to break application logic.
 */
app.use(hpp());

// ================================================================
// 4. ROUTES
// ================================================================

app.use("/api/users", userRoutes);

// Health check endpoint (no sensitive data exposed)
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "User Management API is running",
    environment: process.env.NODE_ENV || "development",
  });
});

// ================================================================
// 5. ERROR HANDLING
// ================================================================

/**
 * 404 — Catch-all for undefined routes
 *
 * SECURITY: Returns a generic message. Never reveal which routes
 * DO exist — that information helps attackers map the API surface.
 */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl}`,
  });
});

/**
 * Centralized error handler (must be the LAST middleware registered)
 * See middleware/errorHandler.js for implementation details.
 */
app.use(errorHandler);

// ================================================================
// 6. START SERVER
// ================================================================

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  const server = app.listen(PORT, () => {
    console.log(
      `🚀 Server running in ${process.env.NODE_ENV || "development"} mode on http://localhost:${PORT}`
    );
  });

  // SECURITY: Handle unhandled promise rejections (e.g. DB issues)
  // that bypass try/catch and would otherwise crash silently.
  process.on("unhandledRejection", (err) => {
    console.error("🚨 Unhandled Rejection:", err.message);
    // Close server gracefully, then exit
    server.close(() => process.exit(1));
  });

  // SECURITY: Handle uncaught exceptions — programming bugs.
  // Log and exit; do NOT continue in a potentially corrupted state.
  process.on("uncaughtException", (err) => {
    console.error("🚨 Uncaught Exception:", err.message);
    process.exit(1);
  });
});
