import { useAuth } from "../../Context/AuthContext";

function ManageUsers() {
  const { registeredUsers, usersLoading, usersError } = useAuth();

  return (
    <div>
      <h2 className="mb-4">Manage Users</h2>
      {usersError && (
        <div className="alert alert-danger" role="alert">
          Could not load users: {usersError}
        </div>
      )}
      <div className="table-responsive">
        <table className="table table-striped">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Age</th>
              <th>Role</th>
              <th>Account</th>
            </tr>
          </thead>
          <tbody>
            {usersLoading ? (
              <tr>
                <td colSpan="6" className="text-center text-muted">
                  Loading users...
                </td>
              </tr>
            ) : usersError ? (
              <tr>
                <td colSpan="6" className="text-center text-muted">
                  User list is unavailable.
                </td>
              </tr>
            ) : registeredUsers.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center text-muted">
                  No user accounts found.
                </td>
              </tr>
            ) : (
              registeredUsers.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.phone || "—"}</td>
                  <td>{user.age || "—"}</td>
                  <td>{user.role}</td>
                  <td>
                    <span className="text-muted">Registered</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ManageUsers;
