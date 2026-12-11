import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Activity, Eye, EyeOff, Stethoscope, User } from "lucide-react";
import Alert from "../../components/common/Alert.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import Input from "../../components/common/Input.jsx";
import { ROLE_DASHBOARD_PATH } from "../../constants/domain.js";
import useAuth from "../../hooks/useAuth.js";
import { extractApiError } from "../../utils/formatters.js";
import { registerSchema } from "../../utils/validators.js";

export default function RegisterPage() {
  const { register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    role: "patient"
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={ROLE_DASHBOARD_PATH[user.role] || "/"} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setApiError("");

    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      const errs = {};
      for (const issue of parsed.error.issues) {
        errs[issue.path[0]] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      const { confirmPassword: _ignored, ...payload } = parsed.data;
      const createdUser = await register(payload);
      navigate(ROLE_DASHBOARD_PATH[createdUser.role] || "/", { replace: true });
    } catch (err) {
      setApiError(extractApiError(err, "Registration failed. Please check your details."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-lg items-center px-4 py-12">
      <Card className="w-full space-y-6">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-white">
            <Activity className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Create your PhysioCare account
          </h1>
          <p className="text-sm text-slate-600">
            Register as a patient seeking care or as a physiotherapist.
          </p>
        </div>

        {apiError && <Alert type="error">{apiError}</Alert>}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Role selector: strictly patient or therapist */}
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-700">
              I am registering as a
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setForm({ ...form, role: "patient" })}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-medium transition ${
                  form.role === "patient"
                    ? "border-teal-600 bg-teal-50 text-teal-800 ring-1 ring-teal-600"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <User className="h-4 w-4" />
                Patient
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, role: "therapist" })}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-medium transition ${
                  form.role === "therapist"
                    ? "border-teal-600 bg-teal-50 text-teal-800 ring-1 ring-teal-600"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Stethoscope className="h-4 w-4" />
                Physiotherapist
              </button>
            </div>
            {fieldErrors.role && (
              <p className="text-xs text-rose-600">{fieldErrors.role}</p>
            )}
          </div>

          <Input
            label="Full Name"
            placeholder="Enter your full name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            error={fieldErrors.fullName}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Email Address"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={fieldErrors.email}
            />
            <Input
              label="Phone Number"
              placeholder="+1 555 010 1000"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              error={fieldErrors.phone}
            />
          </div>

          <Input
            label="Password"
            type={showPassword ? "text" : "password"}
            placeholder="Min 8 chars, include letters & numbers"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            error={fieldErrors.password}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="text-slate-400 hover:text-slate-600"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
          />

          <Input
            label="Confirm Password"
            type={showConfirm ? "text" : "password"}
            placeholder="Re-enter your password"
            value={form.confirmPassword}
            onChange={(e) =>
              setForm({ ...form, confirmPassword: e.target.value })
            }
            error={fieldErrors.confirmPassword}
            rightElement={
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                className="text-slate-400 hover:text-slate-600"
              >
                {showConfirm ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
          />

          {form.role === "therapist" && (
            <Alert type="info">
              New physiotherapist accounts start in <strong>pending</strong>{" "}
              verification status until reviewed by an administrator.
            </Alert>
          )}

          <Button type="submit" loading={submitting} className="w-full">
            Create Account
          </Button>
        </form>

        <p className="text-center text-sm text-slate-600">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-teal-600 hover:text-teal-700">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
