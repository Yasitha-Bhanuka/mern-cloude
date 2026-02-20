import { useState } from "react";

const UserTable = ({ users, onEdit, onDelete, loading }) => {
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  };

  // --- Loading skeleton ---
  if (loading) {
    return (
      <div className="table-card">
        <div className="table-header">
          <div className="table-icon">👥</div>
          <h2>Users Directory</h2>
        </div>
        <div className="skeleton-table">
          {[...Array(4)].map((_, i) => (
            <div className="skeleton-row" key={i}>
              <div className="skeleton skeleton-avatar"></div>
              <div className="skeleton skeleton-text skeleton-wide"></div>
              <div className="skeleton skeleton-text skeleton-medium"></div>
              <div className="skeleton skeleton-text skeleton-narrow"></div>
            </div>
          ))}
        </div>
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="table-card">
      <div className="table-header">
        <div className="table-icon">👥</div>
        <h2>Users Directory</h2>
        <span className="badge">{users.length} user{users.length !== 1 ? "s" : ""}</span>
      </div>

      {users.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h3>No Users Found</h3>
          <p>Start by adding your first user using the form above.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Full Name</th>
                <th>Last Name</th>
                <th>Age</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user, index) => (
                <tr
                  key={user._id}
                  className={deletingId === user._id ? "row-deleting" : ""}
                >
                  <td className="row-number">{index + 1}</td>
                  <td>
                    <div className="user-name">
                      <span className="avatar">
                        {user.fullname.charAt(0)}
                        {user.lastname.charAt(0)}
                      </span>
                      {user.fullname}
                    </div>
                  </td>
                  <td>{user.lastname}</td>
                  <td>
                    <span className="age-badge">{user.age}</span>
                  </td>
                  <td className="email-cell">{user.email}</td>
                  <td>{user.phone}</td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="btn btn-edit"
                        onClick={() => onEdit(user)}
                        title="Edit user"
                        disabled={deletingId === user._id}
                      >
                        ✏️ Edit
                      </button>
                      <button
                        className="btn btn-delete"
                        onClick={() => handleDelete(user._id)}
                        title="Delete user"
                        disabled={deletingId !== null}
                      >
                        {deletingId === user._id ? (
                          <>
                            <span className="btn-spinner"></span>
                            Deleting...
                          </>
                        ) : (
                          "🗑️ Delete"
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default UserTable;
