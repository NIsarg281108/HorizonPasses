import { useMemo, useState } from "react";
import { useAuth } from "../../Context/AuthContext";
import { useToast } from "../../Context/ToastContext";
import { mockUsers } from "../../Data/mockUsers";
import ConfirmModal from "../Common/ConfirmModal";

function ManageUsers() {
  const { registeredUsers, deleteUser, promoteUser } = useAuth();
  const { showToast } = useToast();
  const [pendingAction, setPendingAction] = useState(null);

  const allUsers = useMemo(
    () => [...mockUsers, ...registeredUsers],
    [registeredUsers],
  );
  const registeredIdSet = useMemo(
    () => new Set(registeredUsers.map((reg) => reg.id)),
    [registeredUsers],
  );

  const confirmAction = () => {
    if (!pendingAction) return;
    const { type, user } = pendingAction;
    if (type === "delete") {
      deleteUser(user.id);
      showToast(`Removed user ${user.name}.`, "info");
    } else if (type === "promote") {
      promoteUser(user.id);
      showToast(`${user.name} is now an admin.`, "success");
    }
    setPendingAction(null);
  };

  return (
    <div>
      <h2 className="mb-4">Manage Users</h2>
      <div className="table-responsive">
        <table className="table table-striped">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Age</th>
              <th>Role</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {allUsers.map((user) => {
              const isRegistered = registeredIdSet.has(user.id);
              return (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.phone || "—"}</td>
                  <td>{user.age || "—"}</td>
                  <td>{user.role}</td>
                  <td className="text-nowrap">
                    {isRegistered ? (
                      <>
                        {user.role !== "admin" && (
                          <button
                            type="button"
                            className="btn btn-sm btn-success me-1"
                            onClick={() =>
                              setPendingAction({ type: "promote", user })
                            }
                          >
                            Make Admin
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() =>
                            setPendingAction({ type: "delete", user })
                          }
                        >
                          Delete
                        </button>
                      </>
                    ) : (
                      <span className="text-muted">Demo</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={Boolean(pendingAction)}
        title={
          pendingAction?.type === "promote"
            ? "Promote to admin"
            : "Delete user"
        }
        message={
          pendingAction?.type === "promote"
            ? `Grant administrator permissions to ${pendingAction.user.name}?`
            : pendingAction
              ? `Permanently delete user account ${pendingAction.user.name} (${pendingAction.user.email})?`
              : ""
        }
        confirmLabel={
          pendingAction?.type === "promote" ? "Make Admin" : "Delete user"
        }
        tone={pendingAction?.type === "promote" ? "primary" : "danger"}
        onConfirm={confirmAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}

export default ManageUsers;
