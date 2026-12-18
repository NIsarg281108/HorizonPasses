import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../Context/AuthContext";
import { useToast } from "../Context/ToastContext";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const { setError } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const bookingData = location.state?.bookingData;

  // const handleSubmit = (e) => {
  //   e.preventDefault();
  //   if (login(email, password)) {
  //     navigate("/");
  //   } else {
  //     showToast("Invalid credentials", "danger");
  //   }
  // };
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(email, password);
      if (bookingData?.eventId) {
        navigate(`/event/${encodeURIComponent(bookingData.eventId)}`, {
          replace: true,
          state: { bookingData },
        });
      } else {
        navigate("/");
      }
    } catch (err) {
      setError(err.message || "Login failed");
    }
  };

  return (
    <div className="row justify-content-center hp-auth-wrap">
      <div className="col-md-5">
        <div className="hp-auth-card">
          <p className="hp-hero-eyebrow">Horizon Pass Account</p>
          <h2 className="hp-auth-title">Welcome back</h2>
          <p className="text-muted mb-4">
            Sign in to book tickets, select seats, and manage your stays.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label">Email address</label>
              <input
                type="email"
                className="form-control"
                placeholder="you@horizon.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Password</label>
              <div className="position-relative">
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-control hp-pw-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="hp-pw-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff size={16} strokeWidth={1.8} />
                  ) : (
                    <Eye size={16} strokeWidth={1.8} />
                  )}
                </button>
              </div>
            </div>
            <button type="submit" className="btn btn-primary w-100 py-2">
              Sign in
            </button>
          </form>

          <p className="hp-demo-note mt-3 mb-0">
            Demo: user@horizon.com / user123 · admin@horizon.com / admin123
          </p>
          <p className="mt-3 mb-0 text-center text-muted">
            New to Horizon Pass?{" "}
            <Link
              to="/register"
              state={bookingData ? { bookingData } : undefined}
            >
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
