const express = require("express");
const router = express.Router();
const {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
} = require("../controllers/userController");
const {
  userValidationRules,
  idParamValidation,
  validate,
} = require("../middleware/validate");

/**
 * User Routes
 *
 * SECURITY: Validation middleware runs BEFORE the controller.
 * This "fail fast" pattern means the DB is never queried with
 * unsanitised data. Validation order: express-validator → controller → Mongoose schema.
 *
 * idParamValidation is applied to all routes with :id to reject
 * malformed ObjectIds before they reach Mongoose.
 */

// POST   /api/users       — Create a new user
router.post("/", userValidationRules, validate, createUser);

// GET    /api/users       — List all users
router.get("/", getUsers);

// GET    /api/users/:id   — Get user by ID
router.get("/:id", idParamValidation, validate, getUserById);

// PUT    /api/users/:id   — Update user by ID
router.put("/:id", idParamValidation, userValidationRules, validate, updateUser);

// DELETE /api/users/:id   — Delete user by ID
router.delete("/:id", idParamValidation, validate, deleteUser);

module.exports = router;
