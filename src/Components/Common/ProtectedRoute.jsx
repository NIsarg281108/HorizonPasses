// src/Components/Common/ProtectedRoute.jsx
import { Navigate } from "react-router";
import { useAuth } from "../../Context/AuthContext";

function ProtectedRoute({ children, role }) {
  const { user, justLoggedOut } = useAuth();

  if (!user) {
    // Immediately return to Home on explicit logout; otherwise require sign-in
    return <Navigate to={justLoggedOut ? "/" : "/login"} replace />;
  }

  if (role && user.role !== role) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default ProtectedRoute;
