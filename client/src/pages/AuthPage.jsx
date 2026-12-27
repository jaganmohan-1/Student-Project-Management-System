import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { brand } from "../config/brand.js";
import { authApi } from "../services/api.js";

function AuthLogo() {
  return (
    <Link className="auth-logo" to="/" aria-label={`${brand.name} home`}>
      <span className="logo-mark" aria-hidden="true"><span /><span /><span /></span>
      <span><strong>{brand.name}</strong><small>{brand.descriptor}</small></span>
    </Link>
  );
}

export default function AuthPage({ mode = "login" }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  function getFieldError(field) {
    if (!fieldErrors[field]?.length) return "";
    if (field === "fullName") return "Enter a name from 2 to 80 characters.";
    if (field === "email") return "Enter a valid email address (up to 160 characters).";
    if (field === "password") {
      return isRegister
        ? "Use a password between 8 and 72 characters."
        : "Enter a password of up to 72 characters.";
    }
    return "Please check this field.";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setMessage("");
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const payload = isRegister
      ? { fullName: formData.get("name"), email: formData.get("email"), password: formData.get("password") }
      : { email: formData.get("email"), password: formData.get("password") };

    try {
      await (isRegister ? authApi.register(payload) : authApi.login(payload));
      navigate("/dashboard");
    } catch (requestError) {
      const submittedFieldErrors = requestError.fields || {};
      setFieldErrors(submittedFieldErrors);
      setError(Object.keys(submittedFieldErrors).length
        ? "Please correct the highlighted fields."
        : requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-panel auth-brand-panel">
        <div><AuthLogo /><p className="auth-kicker">Academic work, thoughtfully organized.</p><h1>Bring your<br /><em>best work</em><br />together.</h1><p className="auth-brand-copy">A quieter, clearer workspace for the projects that matter.</p></div>
        <div className="auth-quote"><span>“</span><p>ProjectHub gives our students a shared language for turning good ideas into work they can be proud of.</p><small>Dr. Mira Sen / Faculty mentor</small></div>
      </div>
      <div className="auth-panel auth-form-panel">
        <div className="auth-form-wrap">
          <div className="auth-mobile-logo"><AuthLogo /></div>
          <p className="eyebrow">{isRegister ? "Join your workspace" : "Welcome back"}</p>
          <h2>{isRegister ? "Create your account" : "Sign in to ProjectHub"}</h2>
          <p className="auth-form-intro">{isRegister ? "Set up your profile and start building with your team." : "Pick up where your project left off."}</p>
          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegister && <label><span>Full name</span><div className="input-wrap"><UserRound size={17} /><input id="auth-full-name" type="text" name="name" placeholder="Your name" autoComplete="name" minLength="2" maxLength="80" aria-invalid={Boolean(fieldErrors.fullName)} aria-describedby={fieldErrors.fullName ? "auth-full-name-error" : undefined} required /></div>{getFieldError("fullName") && <p className="auth-field-error" id="auth-full-name-error">{getFieldError("fullName")}</p>}</label>}
            <label><span>University email</span><div className="input-wrap"><Mail size={17} /><input id="auth-email" type="email" name="email" placeholder="you@university.edu" autoComplete="email" maxLength="160" aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? "auth-email-error" : undefined} required /></div>{getFieldError("email") && <p className="auth-field-error" id="auth-email-error">{getFieldError("email")}</p>}</label>
            <label><span>Password</span><div className="input-wrap"><LockKeyhole size={17} /><input id="auth-password" type={showPassword ? "text" : "password"} name="password" placeholder="At least 8 characters" autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? "8" : undefined} maxLength="72" aria-invalid={Boolean(fieldErrors.password)} aria-describedby={fieldErrors.password ? "auth-password-error" : undefined} required /><button className="password-toggle" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>{getFieldError("password") && <p className="auth-field-error" id="auth-password-error">{getFieldError("password")}</p>}</label>
            {isRegister && <p className="auth-role-note">New accounts are for students. Faculty accounts must be provisioned by a system operator.</p>}
            {!isRegister && <div className="form-options"><label className="check-option"><input type="checkbox" /> <span>Remember me</span></label><button className="forgot-password" type="button" onClick={() => setMessage("Password recovery is not configured yet. Please contact your workspace administrator.")}>Forgot password?</button></div>}
            <button className="button auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? "Working..." : isRegister ? "Create account" : "Sign in"} {!isSubmitting && <ArrowRight size={16} />}</button>
            {error && <p className="form-error" role="alert">{error}</p>}
            {message && <p className="form-message" role="status">{message}</p>}
          </form>
          <p className="auth-switch">{isRegister ? "Already have an account?" : "New to ProjectHub?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link></p>
          <p className="auth-legal">By continuing, you agree to ProjectHub's terms and privacy policy.</p>
        </div>
      </div>
    </main>
  );
}
