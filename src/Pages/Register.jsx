import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../Context/AuthContext";

function Register() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    dob: "",
    password: "",
    confirmPassword: "",
    agree: false,
  });
  const [errors, setErrors] = useState({});
  const [age, setAge] = useState(null);
  const [passwordStrength, setPasswordStrength] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const bookingData = location.state?.bookingData;

  const calculateAge = (dob) => {
    const today = new Date();
    const birthDate = new Date(dob);
    let calculatedAge = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      calculatedAge--;
    }
    setAge(calculatedAge);
    return calculatedAge;
  };

  const checkPasswordStrength = (password) => {
    if (password.length === 0) return "";
    if (password.length < 8) return "Weak";
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    const strengthCount = [hasUpper, hasLower, hasNumber, hasSpecial].filter(
      Boolean,
    ).length;
    if (password.length >= 8 && strengthCount >= 4) return "Strong";
    if (password.length >= 8 && strengthCount >= 2) return "Medium";
    return "Weak";
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue =
      type === "checkbox"
        ? checked
        : name === "phone"
          ? value.replace(/\D/g, "").slice(0, 10)
          : value;
    setFormData({ ...formData, [name]: newValue });

    if (name === "dob" && value) {
      const calcAge = calculateAge(value);
      if (calcAge !== null && calcAge < 13) {
        setErrors((prev) => ({
          ...prev,
          dob: "You must be at least 13 years old",
        }));
      } else {
        setErrors((prev) => ({ ...prev, dob: "" }));
      }
    }

    if (name === "password") {
      setPasswordStrength(checkPasswordStrength(value));
      if (formData.confirmPassword && formData.confirmPassword !== value) {
        setErrors((prev) => ({
          ...prev,
          confirmPassword: "Passwords do not match",
        }));
      } else {
        setErrors((prev) => ({ ...prev, confirmPassword: "" }));
      }
    }

    if (name === "confirmPassword") {
      if (value !== formData.password) {
        setErrors((prev) => ({
          ...prev,
          confirmPassword: "Passwords do not match",
        }));
      } else {
        setErrors((prev) => ({ ...prev, confirmPassword: "" }));
      }
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = "Full name is required";
    } else if (formData.name.trim().length < 3) {
      newErrors.name = "Name must be at least 3 characters long";
    } else if (!/^[A-Za-z\s]+$/.test(formData.name.trim())) {
      newErrors.name = "Name can only contain letters and spaces";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required";
    } else if (!/^[6-9]\d{9}$/.test(formData.phone.trim())) {
      newErrors.phone =
        "Enter a valid 10-digit mobile number starting with 6-9";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email address is required";
    } else if (formData.email.length > 50) {
      newErrors.email = "Email must be less than 50 characters";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(formData.email.trim())) {
      newErrors.email = "Enter a valid email address (e.g., name@example.com)";
    }

    if (!formData.dob) {
      newErrors.dob = "Date of birth is required";
    } else {
      const today = new Date();
      const birthDate = new Date(formData.dob);
      if (birthDate > today) {
        newErrors.dob = "Date of birth cannot be in the future";
      } else {
        const calcAge = calculateAge(formData.dob);
        if (calcAge < 13) {
          newErrors.dob = "You must be at least 13 years old to register";
        }
      }
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters long";
    } else if (
      !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>])/.test(
        formData.password,
      )
    ) {
      newErrors.password =
        "Password must contain uppercase, lowercase, number, and special character";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    if (!formData.agree) {
      newErrors.agree = "You must accept the Terms & Conditions";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      await register({
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        dob: formData.dob,
        age: calculateAge(formData.dob),
        password: formData.password,
      });
      setShowSuccess(true);
      setErrors({});
      setTimeout(() => {
        navigate("/login", {
          state: bookingData ? { bookingData } : undefined,
        });
      }, 1500);
    } catch (error) {
      setErrors({ email: error.message || "Registration failed. Try again." });
    }
  };

  return (
    <div className="row justify-content-center hp-auth-wrap">
      <div className="col-md-7 col-lg-6">
        <div className="hp-auth-card">
          <p className="hp-hero-eyebrow">New Membership</p>
          <h2 className="hp-auth-title">Create your Horizon Pass</h2>
          <p className="text-muted mb-4">
            Book premieres, live performances, workshops, and luxury resorts.
          </p>

          {showSuccess && (
            <div className="alert alert-success">
              Registration successful! Redirecting to login...
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                className={`form-control ${errors.name ? "is-invalid" : ""}`}
                placeholder="e.g., John Doe"
                name="name"
                value={formData.name}
                onChange={handleChange}
              />
              {errors.name && (
                <div className="invalid-feedback">{errors.name}</div>
              )}
            </div>

            <div className="mb-3">
              <label className="form-label">Phone Number *</label>
              <input
                type="tel"
                className={`form-control ${errors.phone ? "is-invalid" : ""}`}
                placeholder="10-digit mobile number"
                name="phone"
                required
                value={formData.phone}
                onChange={handleChange}
                maxLength={10}
                inputMode="numeric"
                autoComplete="tel"
                pattern="[0-9]{10}"
                aria-describedby={errors.phone ? "phone-error" : undefined}
              />
              {errors.phone && (
                <div className="invalid-feedback" id="phone-error">
                  {errors.phone}
                </div>
              )}
            </div>

            <div className="mb-3">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className={`form-control ${errors.email ? "is-invalid" : ""}`}
                placeholder="you@example.com"
                name="email"
                value={formData.email}
                onChange={handleChange}
              />
              {errors.email && (
                <div className="invalid-feedback">{errors.email}</div>
              )}
            </div>

            <div className="mb-3">
              <label className="form-label">Date of Birth *</label>
              <input
                type="date"
                className={`form-control ${errors.dob ? "is-invalid" : ""}`}
                name="dob"
                value={formData.dob}
                onChange={handleChange}
                max={new Date().toISOString().split("T")[0]}
              />
              {errors.dob && (
                <div className="invalid-feedback">{errors.dob}</div>
              )}
              {age !== null && !errors.dob && (
                <small className="text-muted">Age: {age} years</small>
              )}
            </div>

            <div className="mb-3">
              <label className="form-label">Password *</label>
              <div className="position-relative">
                <input
                  type={showPassword ? "text" : "password"}
                  className={`form-control hp-pw-input ${
                    errors.password ? "is-invalid" : ""
                  }`}
                  placeholder="Min 8 characters with upper, lower, number, special"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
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
              {errors.password && (
                <div className="invalid-feedback d-block">
                  {errors.password}
                </div>
              )}
              {passwordStrength && !errors.password && (
                <small
                  className={`text-${
                    passwordStrength === "Strong"
                      ? "success"
                      : passwordStrength === "Medium"
                        ? "warning"
                        : "danger"
                  }`}
                >
                  Password Strength: {passwordStrength}
                </small>
              )}
            </div>

            <div className="mb-3">
              <label className="form-label">Confirm Password *</label>
              <div className="position-relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  className={`form-control hp-pw-input ${
                    errors.confirmPassword ? "is-invalid" : ""
                  }`}
                  placeholder="Re-enter your password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                />
                <button
                  type="button"
                  className="hp-pw-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={16} strokeWidth={1.8} />
                  ) : (
                    <Eye size={16} strokeWidth={1.8} />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <div className="invalid-feedback d-block">
                  {errors.confirmPassword}
                </div>
              )}
            </div>

            <div className="mb-3 form-check">
              <input
                type="checkbox"
                className={`form-check-input ${errors.agree ? "is-invalid" : ""}`}
                id="agree"
                name="agree"
                checked={formData.agree}
                onChange={handleChange}
              />
              <label className="form-check-label" htmlFor="agree">
                I agree to the Terms & Conditions and Privacy Policy *
              </label>
              {errors.agree && (
                <div className="invalid-feedback d-block">{errors.agree}</div>
              )}
            </div>

            <button type="submit" className="btn btn-primary w-100 py-2">
              Create Account
            </button>
          </form>

          <p className="mt-3 mb-0 text-center text-muted">
            Already have an account?{" "}
            <Link
              to="/login"
              state={bookingData ? { bookingData } : undefined}
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
