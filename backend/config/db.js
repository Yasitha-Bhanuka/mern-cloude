const mongoose = require("mongoose");

/**
 * MongoDB Connection Module
 *
 * SECURITY DECISIONS:
 * 1. strictQuery: true — prevents Mongoose from accepting fields not defined in the schema.
 *    This stops NoSQL injection via unexpected query parameters.
 * 2. Connection event listeners — provide visibility into connection state
 *    without leaking sensitive details to the client.
 * 3. Graceful shutdown — ensures in-flight operations complete before
 *    the process exits, preventing data corruption.
 */

const connectDB = async () => {
  try {
    // SECURITY: strictQuery prevents queries with fields not in schema,
    // reducing the attack surface for NoSQL injection.
    mongoose.set("strictQuery", true);

    const conn = await mongoose.connect(process.env.MONGO_URI, {
      // SECURITY: serverSelectionTimeoutMS prevents the app from hanging
      // indefinitely if MongoDB is unreachable, enabling fail-fast behaviour.
      serverSelectionTimeoutMS: 5000,
      // SECURITY: socketTimeoutMS closes idle sockets that could be hijacked.
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

    // ---- Connection lifecycle event listeners ----

    mongoose.connection.on("error", (err) => {
      // SECURITY: Log only the error message, never the full connection string
      // which contains credentials.
      console.error(`❌ MongoDB runtime error: ${err.message}`);
    });

    mongoose.connection.on("disconnected", () => {
      console.warn("⚠️  MongoDB disconnected. Attempting reconnection...");
    });

    mongoose.connection.on("reconnected", () => {
      console.log("🔄 MongoDB reconnected successfully");
    });
  } catch (error) {
    // SECURITY: Only log the error message — never the full URI 
    // which contains credentials.
    console.error(`❌ MongoDB Connection Failed: ${error.message}`);
    process.exit(1);
  }
};

/**
 * Graceful shutdown handler.
 * Ensures pending Mongoose operations complete before the process exits.
 */
const gracefulShutdown = async (signal) => {
  console.log(`\n🛑 ${signal} received. Closing MongoDB connection...`);
  await mongoose.connection.close();
  console.log("✅ MongoDB connection closed. Exiting process.");
  process.exit(0);
};

// Listen for OS termination signals
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

module.exports = connectDB;
