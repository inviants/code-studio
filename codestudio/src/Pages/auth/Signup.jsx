
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  UserRound,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  MailCheck,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import AuthField from "./AuthField";

const STRENGTH = [
  { label: "Too short", color: "bg-danger" },
  { label: "Weak", color: "bg-danger" },
  { label: "Fair", color: "bg-warning" },
  { label: "Good", color: "bg-info" },
  { label: "Strong", color: "bg-success" },
];

function scorePassword(password) {
  if (password.length < 8) return 0;
  let score = 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 14) score++;
  return score;
}

export default function Signup() {
  const navigate = useNavigate();
  const { signUp, verifyEmail } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");

  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const strength = useMemo(() => scorePassword(password), [password]);

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { error } = await signUp({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
      });

      if (error) throw error;

      setOtpSent(true);
    } catch (err) {
      setError(err.message || "Unable to create account.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await verifyEmail({
        email: email.trim(),
        otp,
      });

      if (error) throw error;

      navigate("/code-studio", { replace: true });
    } catch (err) {
      setError(err.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  if (otpSent) {
    return (
      <div>
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-success/20 bg-success/10 text-success">
          <MailCheck size={28} />
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Verify your email
        </h1>

        <p className="mt-3 text-[15px] leading-6 text-ink-3">
          Enter the 6-digit verification code sent to{" "}
          <span className="font-medium text-ink">{email}</span>.
        </p>

        {error && (
          <div role="alert" className="mt-6 flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger/10 p-3.5 text-sm text-danger">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-7 space-y-5">
          <AuthField
            label="Verification code"
            icon={Mail}
            type="text"
            required
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            placeholder="Enter 6-digit OTP"
          />

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white shadow-lg shadow-brand/20 transition hover:bg-brand-hover disabled:opacity-60"
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <>
                Verify email <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-3">
          Wrong email?{" "}
          <button
            type="button"
            onClick={() => {
              setOtpSent(false);
              setOtp("");
              setError("");
            }}
            className="font-semibold text-brand hover:underline"
          >
            Go back
          </button>
        </p>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight text-ink">
        Create your account
      </h1>

      <p className="mt-2 text-[15px] text-ink-3">
        Start practising in under a minute.
      </p>

      {error && (
        <div role="alert" className="mt-6 flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger/10 p-3.5 text-sm text-danger">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSignup} className="mt-7 space-y-5">
        <AuthField
          label="Full name"
          icon={UserRound}
          required
          minLength={2}
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Your full name"
        />

        <AuthField
          label="Email address"
          icon={Mail}
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />

        <div>
          <AuthField
            label="Password"
            icon={Lock}
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
          />

          {password && (
            <div className="mt-2.5" aria-live="polite">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((step) => (
                  <span
                    key={step}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      strength >= step
                        ? STRENGTH[strength].color
                        : "bg-white/10"
                    }`}
                  />
                ))}
              </div>

              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-3">
                {strength === 4 && (
                  <CheckCircle2 size={12} className="text-success" />
                )}
                Password strength:{" "}
                <span className="font-medium text-ink-2">
                  {STRENGTH[strength].label}
                </span>
              </p>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white shadow-lg shadow-brand/20 transition hover:bg-brand-hover disabled:opacity-60"
        >
          {loading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <>
              Create account <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-3">
        Already have an account?{" "}
        <Link
          to="/code-studio/login"
          className="font-semibold text-brand hover:underline"
        >
          Sign in
        </Link>
      </p>
    </>
  );
}
