import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
  timeout: 10000, // 10 second timeout to avoid hanging requests
});

/**
 * Extracts a user-friendly error message from Axios error responses.
 * Handles network errors, timeouts, and server validation errors.
 */
export const extractErrorMessage = (error) => {
  if (error.response) {
    // Server responded with an error status
    const { data } = error.response;

    // If server returned field-level validation errors, return them
    if (data.errors && Array.isArray(data.errors)) {
      return {
        message: data.message || "Validation failed",
        fieldErrors: data.errors, // [{ field, message }]
      };
    }

    return { message: data.message || "Something went wrong" };
  }

  if (error.request) {
    // Request was made but no response received
    return {
      message: "Cannot reach the server. Please check if the backend is running.",
    };
  }

  // Something else went wrong
  return { message: error.message || "An unexpected error occurred" };
};

// User API calls
export const getUsers = () => API.get("/users");
export const getUser = (id) => API.get(`/users/${id}`);
export const createUser = (userData) => API.post("/users", userData);
export const updateUser = (id, userData) => API.put(`/users/${id}`, userData);
export const deleteUser = (id) => API.delete(`/users/${id}`);
