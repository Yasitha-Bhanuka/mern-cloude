const mongoose = require("mongoose");

/**
 * User Schema
 *
 * SECURITY DECISIONS:
 * 1. trim + lowercase on strings — normalises input to prevent
 *    case-sensitive duplicates and leading/trailing whitespace abuse.
 * 2. unique index on email — enforced at the DB level, not just in
 *    application code. Even if the app-level check is bypassed (race
 *    condition), the DB will reject the duplicate.
 * 3. Schema-level validation is the LAST line of defence. We also
 *    validate in express-validator middleware (first line). This
 *    "defence in depth" approach means a bug in either layer alone
 *    won't compromise data integrity.
 * 4. select: false is NOT used here because fields are non-sensitive.
 *    If passwords or tokens were stored, they would use select: false.
 * 5. timestamps: true — provides audit trail (createdAt, updatedAt)
 *    without extra code, useful for compliance and debugging.
 */

const userSchema = new mongoose.Schema(
  {
    fullname: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters"],
      maxlength: [50, "Full name cannot exceed 50 characters"],
    },
    lastname: {
      type: String,
      required: [true, "Last name is required"],
      trim: true,
      minlength: [2, "Last name must be at least 2 characters"],
      maxlength: [50, "Last name cannot exceed 50 characters"],
    },
    age: {
      type: Number,
      required: [true, "Age is required"],
      min: [1, "Age must be at least 1"],
      max: [150, "Age cannot exceed 150"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      // SECURITY: `unique` creates a MongoDB unique index, providing
      // database-level protection against duplicates even under
      // concurrent writes. This is stronger than app-level checks alone.
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please enter a valid email address",
      ],
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      match: [
        /^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{3,15}$/,
        "Please enter a valid phone number",
      ],
    },
  },
  {
    timestamps: true,
    // SECURITY: toJSON transform removes __v and renames _id to id,
    // presenting a cleaner API surface that doesn't leak Mongoose internals.
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// SECURITY: Index on email ensures fast lookups and enforces uniqueness
// at the database level — the strongest guarantee against duplicates.
userSchema.index({ email: 1 });

module.exports = mongoose.model("User", userSchema);
