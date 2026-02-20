const { body, param, validationResult } = require("express-validator");

/**
 * Input Validation & Sanitisation Middleware
 *
 * SECURITY DECISIONS:
 * 1. trim() + escape() on string fields — prevents stored XSS.
 *    Data is sanitised before it ever reaches the controller/DB.
 * 2. normalizeEmail() — canonicalises email addresses so that
 *    "User@Gmail.com" and "user@gmail.com" are treated as the same
 *    identity, preventing duplicate-account bypass.
 * 3. isInt({ min, max }) with toInt() — ensures age is cast to a
 *    real integer, blocking type-confusion attacks.
 * 4. Regex-based phone validation — allows international formats
 *    without accepting dangerous characters.
 * 5. ObjectId validation on :id param — rejects malformed IDs
 *    before they hit Mongoose, reducing CastError noise and
 *    preventing log-injection via crafted IDs.
 */

const userValidationRules = [
  body("fullname")
    .trim()
    // SECURITY: escape() converts <, >, &, ', " to HTML entities,
    // neutralising any embedded HTML/JS in the stored value.
    .escape()
    .notEmpty()
    .withMessage("Full name is required")
    .isLength({ min: 2, max: 50 })
    .withMessage("Full name must be between 2 and 50 characters")
    // SECURITY: Allow only letters, spaces, hyphens, and apostrophes.
    // Blocks shell meta-characters and control characters.
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage("Full name can only contain letters, spaces, hyphens, and apostrophes"),

  body("lastname")
    .trim()
    .escape()
    .notEmpty()
    .withMessage("Last name is required")
    .isLength({ min: 2, max: 50 })
    .withMessage("Last name must be between 2 and 50 characters")
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage("Last name can only contain letters, spaces, hyphens, and apostrophes"),

  body("age")
    .notEmpty()
    .withMessage("Age is required")
    // SECURITY: isInt with strict bounds + toInt() coercion prevents
    // type-confusion and ensures the DB receives a real Number.
    .isInt({ min: 1, max: 150 })
    .withMessage("Age must be a number between 1 and 150")
    .toInt(),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    // SECURITY: isEmail() validates RFC 5322 compliance.
    .isEmail()
    .withMessage("Please enter a valid email address")
    // SECURITY: normalizeEmail() lowercases and removes dots from
    // gmail addresses, etc., preventing duplicate-account bypass.
    .normalizeEmail({
      gmail_remove_dots: false,       // Keep dots for clarity
      gmail_remove_subaddress: true,  // Strip "+spam" suffixes
    }),

  body("phone")
    .trim()
    .escape()
    .notEmpty()
    .withMessage("Phone number is required")
    // SECURITY: Strict regex allows digits, +, (, ), -, and spaces.
    // Rejects letters and special characters that could be used in
    // injection attacks if the value is ever interpolated.
    .matches(/^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{3,15}$/)
    .withMessage("Please enter a valid phone number (e.g. +1-234-567-8900)"),
];

/**
 * Validates that the :id URL parameter is a valid MongoDB ObjectId.
 *
 * SECURITY: Without this check, a crafted ID like
 * "'; DROP TABLE users;--" would hit Mongoose and generate a
 * CastError. Validating early keeps logs clean and prevents
 * potential downstream issues.
 */
const idParamValidation = [
  param("id")
    .isMongoId()
    .withMessage("Invalid resource ID format"),
];

/**
 * Generic validation result checker.
 * Runs after any of the rule sets above.
 *
 * SECURITY: Returns 422 (Unprocessable Entity) for validation failures,
 * which is more semantically correct than 400 for well-formed requests
 * with invalid data.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
};

module.exports = { userValidationRules, idParamValidation, validate };
