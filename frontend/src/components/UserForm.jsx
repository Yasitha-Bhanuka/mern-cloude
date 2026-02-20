import { useState, useEffect, useRef } from "react";

const initialFormState = {
  fullname: "",
  lastname: "",
  age: "",
  email: "",
  phone: "",
};

const UserForm = ({ onSubmit, editingUser, onCancel, submitting }) => {
  const [formData, setFormData] = useState(initialFormState);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [serverError, setServerError] = useState("");
  const firstInputRef = useRef(null);

  // Populate form when editing, reset when switching modes
  useEffect(() => {
    if (editingUser) {
      setFormData({
        fullname: editingUser.fullname || "",
        lastname: editingUser.lastname || "",
        age: editingUser.age || "",
        email: editingUser.email || "",
        phone: editingUser.phone || "",
      });
    } else {
      setFormData(initialFormState);
    }
    setErrors({});
    setTouched({});
    setServerError("");
    firstInputRef.current?.focus();
  }, [editingUser]);

  // --- Validation ---
  const validators = {
    fullname: (v) => {
      if (!v.trim()) return "Full name is required";
      if (v.trim().length < 2) return "Full name must be at least 2 characters";
      if (v.trim().length > 50) return "Full name cannot exceed 50 characters";
      return "";
    },
    lastname: (v) => {
      if (!v.trim()) return "Last name is required";
      if (v.trim().length < 2) return "Last name must be at least 2 characters";
      if (v.trim().length > 50) return "Last name cannot exceed 50 characters";
      return "";
    },
    age: (v) => {
      if (v === "" || v === undefined || v === null) return "Age is required";
      const age = parseInt(v);
      if (isNaN(age)) return "Age must be a valid number";
      if (age < 1 || age > 150) return "Age must be between 1 and 150";
      return "";
    },
    email: (v) => {
      if (!v.trim()) return "Email is required";
      if (!/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(v))
        return "Please enter a valid email (e.g. user@example.com)";
      return "";
    },
    phone: (v) => {
      if (!v.trim()) return "Phone number is required";
      if (!/^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{3,15}$/.test(v))
        return "Please enter a valid phone (e.g. +1-234-567-8900)";
      return "";
    },
  };

  const validateField = (name, value) => validators[name]?.(value) || "";

  const validateAll = () => {
    const newErrors = {};
    Object.keys(formData).forEach((key) => {
      const error = validateField(key, formData[key]);
      if (error) newErrors[key] = error;
    });
    return newErrors;
  };

  const isFormEmpty = Object.values(formData).every((v) => v === "" || v === undefined);

  // --- Event handlers ---
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setServerError(""); // Clear server error on any edit

    // Re-validate if field was already touched or had an error
    if (touched[name] || errors[name]) {
      const error = validateField(name, value);
      setErrors((prev) => ({ ...prev, [name]: error }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    // Mark all fields as touched
    const allTouched = {};
    Object.keys(formData).forEach((k) => (allTouched[k] = true));
    setTouched(allTouched);

    // Validate all fields
    const newErrors = validateAll();
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) return;

    try {
      await onSubmit({ ...formData, age: parseInt(formData.age) });
      // Only reset form on create (not edit — parent controls edit state)
      if (!editingUser) {
        setFormData(initialFormState);
        setErrors({});
        setTouched({});
      }
    } catch (errorInfo) {
      // Handle server-side validation errors (returned from parent)
      if (errorInfo?.fieldErrors) {
        const serverFieldErrors = {};
        errorInfo.fieldErrors.forEach((fe) => {
          serverFieldErrors[fe.field] = fe.message;
        });
        setErrors((prev) => ({ ...prev, ...serverFieldErrors }));
      }
      if (errorInfo?.message) {
        setServerError(errorInfo.message);
      }
    }
  };

  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <div className="form-card">
      <div className="form-header">
        <div className="form-icon">{editingUser ? "✏️" : "➕"}</div>
        <h2>{editingUser ? "Edit User" : "Add New User"}</h2>
        {editingUser && (
          <span className="badge badge-warning">Editing</span>
        )}
      </div>



      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="fullname">
              Full Name <span className="required">*</span>
            </label>
            <input
              ref={firstInputRef}
              id="fullname"
              type="text"
              name="fullname"
              placeholder="Enter full name"
              value={formData.fullname}
              onChange={handleChange}
              onBlur={handleBlur}
              className={errors.fullname && touched.fullname ? "input-error" : ""}
              disabled={submitting}
              autoComplete="given-name"
            />
            {errors.fullname && touched.fullname && (
              <span className="error-text">⚠ {errors.fullname}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="lastname">
              Last Name <span className="required">*</span>
            </label>
            <input
              id="lastname"
              type="text"
              name="lastname"
              placeholder="Enter last name"
              value={formData.lastname}
              onChange={handleChange}
              onBlur={handleBlur}
              className={errors.lastname && touched.lastname ? "input-error" : ""}
              disabled={submitting}
              autoComplete="family-name"
            />
            {errors.lastname && touched.lastname && (
              <span className="error-text">⚠ {errors.lastname}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="age">
              Age <span className="required">*</span>
            </label>
            <input
              id="age"
              type="number"
              name="age"
              placeholder="Enter age"
              value={formData.age}
              onChange={handleChange}
              onBlur={handleBlur}
              className={errors.age && touched.age ? "input-error" : ""}
              disabled={submitting}
              min="1"
              max="150"
            />
            {errors.age && touched.age && (
              <span className="error-text">⚠ {errors.age}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="email">
              Email <span className="required">*</span>
            </label>
            <input
              id="email"
              type="email"
              name="email"
              placeholder="user@example.com"
              value={formData.email}
              onChange={handleChange}
              onBlur={handleBlur}
              className={errors.email && touched.email ? "input-error" : ""}
              disabled={submitting}
              autoComplete="email"
            />
            {errors.email && touched.email && (
              <span className="error-text">⚠ {errors.email}</span>
            )}
          </div>

          <div className="form-group full-width">
            <label htmlFor="phone">
              Phone <span className="required">*</span>
            </label>
            <input
              id="phone"
              type="tel"
              name="phone"
              placeholder="+1-234-567-8900"
              value={formData.phone}
              onChange={handleChange}
              onBlur={handleBlur}
              className={errors.phone && touched.phone ? "input-error" : ""}
              disabled={submitting}
              autoComplete="tel"
            />
            {errors.phone && touched.phone && (
              <span className="error-text">⚠ {errors.phone}</span>
            )}
          </div>
        </div>

        {/* Validation summary */}
        {errorCount > 0 && Object.values(touched).some(Boolean) && (
          <p className="validation-summary">
            ⚠ {errorCount} field{errorCount > 1 ? "s" : ""} need{errorCount === 1 ? "s" : ""} correction
          </p>
        )}

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || isFormEmpty}
          >
            {submitting ? (
              <>
                <span className="btn-spinner"></span>
                {editingUser ? "Updating..." : "Creating..."}
              </>
            ) : (
              <>{editingUser ? "💾 Update User" : "➕ Create User"}</>
            )}
          </button>
          {editingUser && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancel}
              disabled={submitting}
            >
              ✖ Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default UserForm;
