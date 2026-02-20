import { useState, useEffect, useCallback } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import UserForm from "./components/UserForm";
import UserTable from "./components/UserTable";
import * as userApi from "./api/userApi";
import { extractErrorMessage } from "./api/userApi";
import "./App.css";

function App() {
  const [users, setUsers] = useState([]);
  const [editingUser, setEditingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [fetchError, setFetchError] = useState("");

  // --- Fetch users with retry info ---
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError("");
      const response = await userApi.getUsers();
      setUsers(response.data.data);
    } catch (error) {
      const { message } = extractErrorMessage(error);
      setFetchError(message);
      toast.error(message);
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // --- Create user ---
  const handleCreate = async (userData) => {
    setSubmitting(true);
    try {
      await userApi.createUser(userData);
      toast.success("User created successfully! 🎉");
      await fetchUsers();
    } catch (error) {
      const errorInfo = extractErrorMessage(error);
      toast.error(errorInfo.message);
      // Re-throw so the form can display field-level errors
      throw errorInfo;
    } finally {
      setSubmitting(false);
    }
  };

  // --- Update user ---
  const handleUpdate = async (userData) => {
    setSubmitting(true);
    try {
      await userApi.updateUser(editingUser._id, userData);
      toast.success("User updated successfully! ✅");
      setEditingUser(null);
      await fetchUsers();
    } catch (error) {
      const errorInfo = extractErrorMessage(error);
      toast.error(errorInfo.message);
      throw errorInfo;
    } finally {
      setSubmitting(false);
    }
  };

  // --- Delete user (returns a promise so the table can track it) ---
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user?")) {
      return;
    }

    try {
      await userApi.deleteUser(id);
      toast.success("User deleted successfully! 🗑️");
      // If we were editing the deleted user, cancel the edit
      if (editingUser && editingUser._id === id) {
        setEditingUser(null);
      }
      await fetchUsers();
    } catch (error) {
      const { message } = extractErrorMessage(error);
      toast.error(message);
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancel = () => {
    setEditingUser(null);
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <span className="logo-icon">👤</span>
            <div>
              <h1>User Management</h1>
              <p className="subtitle">Manage your users with ease</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container">
        <UserForm
          onSubmit={editingUser ? handleUpdate : handleCreate}
          editingUser={editingUser}
          onCancel={handleCancel}
          submitting={submitting}
        />

        {/* Connection error banner with retry */}
        {fetchError && !loading && (
          <div className="alert alert-error">
            <span className="alert-icon">🔌</span>
            <span>{fetchError}</span>
            <button className="btn btn-retry" onClick={fetchUsers}>
              🔄 Retry
            </button>
          </div>
        )}

        <UserTable
          users={users}
          onEdit={handleEdit}
          onDelete={handleDelete}
          loading={loading}
        />
      </main>

      <footer className="app-footer">
        <p>MERN User Management &copy; {new Date().getFullYear()}</p>
      </footer>

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        theme="colored"
      />
    </div>
  );
}

export default App;
