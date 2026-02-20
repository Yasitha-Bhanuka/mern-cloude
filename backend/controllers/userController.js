const User = require("../models/User");
const AppError = require("../utils/AppError");

/**
 * User Controller — CRUD Operations
 *
 * SECURITY DECISIONS:
 * 1. Every handler uses next(error) to delegate to the centralized
 *    error middleware, ensuring uniform error responses and preventing
 *    stack trace leaks.
 * 2. Only whitelisted fields from req.body are extracted (destructuring).
 *    This prevents mass-assignment attacks where an attacker sends extra
 *    fields like { isAdmin: true } that shouldn't be writable.
 * 3. Duplicate email checks use a case-insensitive query via the email
 *    field's `lowercase: true` in the schema + normalizeEmail() in validation.
 * 4. findByIdAndUpdate uses { new: true, runValidators: true } to ensure
 *    schema validations run on updates, not just on creation.
 */

// @desc    Create a new user
// @route   POST /api/users
// @access  Public
const createUser = async (req, res, next) => {
  try {
    // SECURITY: Destructure only allowed fields — prevents mass assignment.
    const { fullname, lastname, age, email, phone } = req.body;

    // SECURITY: Application-level duplicate check before attempting insert.
    // The DB-level unique index is the real guard (handles race conditions),
    // but this check provides a friendlier error message.
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      throw new AppError("A user with this email already exists", 409);
    }

    const user = await User.create({ fullname, lastname, age, email, phone });

    // HTTP 201 Created — correct status for resource creation
    res.status(201).json({
      success: true,
      message: "User created successfully",
      data: user,
    });
  } catch (error) {
    next(error); // Delegate to centralized error handler
  }
};

// @desc    Get all users
// @route   GET /api/users
// @access  Public
const getUsers = async (req, res, next) => {
  try {
    // SECURITY: .lean() returns plain JS objects instead of Mongoose documents,
    // which is faster and prevents accidental model method calls in responses.
    const users = await User.find().sort({ createdAt: -1 }).lean();

    // HTTP 200 OK — standard success response
    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single user by ID
// @route   GET /api/users/:id
// @access  Public
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).lean();

    if (!user) {
      // HTTP 404 Not Found — resource does not exist
      throw new AppError("User not found", 404);
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a user
// @route   PUT /api/users/:id
// @access  Public
const updateUser = async (req, res, next) => {
  try {
    const { fullname, lastname, age, email, phone } = req.body;

    // SECURITY: Check if email is taken by ANOTHER user (exclude current user).
    // Uses $ne (not equal) operator to skip the user being updated.
    const emailTaken = await User.findOne({
      email: email.toLowerCase(),
      _id: { $ne: req.params.id },
    });

    if (emailTaken) {
      // HTTP 409 Conflict — duplicate resource
      throw new AppError("Another user with this email already exists", 409);
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { fullname, lastname, age, email, phone },
      {
        new: true,          // Return the modified document
        runValidators: true, // SECURITY: Re-run schema validators on update
      }
    );

    if (!user) {
      throw new AppError("User not found", 404);
    }

    // HTTP 200 OK — successful update
    res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a user
// @route   DELETE /api/users/:id
// @access  Public
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      throw new AppError("User not found", 404);
    }

    // HTTP 200 OK with confirmation data
    // (some APIs use 204 No Content, but we return the deleted user
    //  so the frontend can show a confirmation message with details)
    res.status(200).json({
      success: true,
      message: "User deleted successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createUser, getUsers, getUserById, updateUser, deleteUser };
