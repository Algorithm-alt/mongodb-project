import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Mail } from "lucide-react";
import { Logo } from "../components/brand/Logo";
import { api } from "../lib/api";

type RecoveryResponse = { message:string; challengeId:string; issuedAt:string; expiresAt:string; resendAvailableAt:string; serverTime:string };

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await api<{data:RecoveryResponse}>("/api/v1/auth/forgot-password", {
        method:"POST",
        body:JSON.stringify({email:email.trim().toLowerCase()}),
      });
      sessionStorage.setItem("inventra_recovery", JSON.stringify({email:email.trim().toLowerCase(), recovery:response.data}));
      navigate("/verify-reset-code", { state:{ email:email.trim().toLowerCase(), recovery:response.data } });
    } catch (err:any) {
      setError(err.message || "Unable to start password recovery.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-shell auth-recovery-shell">
      <div className="auth-recovery-side">
        <Link className="auth-back" to="/login"><ArrowLeft size={16}/>Back to sign in</Link>
        <section className="auth-card recovery-card" aria-labelledby="forgot-title">
          <div className="recovery-brand"><Logo size={40} showTag={false}/></div>
          <div className="recovery-icon"><Mail size={22}/></div>
          <h2 id="forgot-title">Forgot your password?</h2>
          <p className="sub">Enter your account email and we’ll send a six-digit recovery code.</p>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <form onSubmit={submit}>
            <div className="field">
              <label className="label" htmlFor="recovery-email">Email address</label>
              <input id="recovery-email" className="input" type="email" autoComplete="email" required maxLength={254}
                value={email} onChange={event=>setEmail(event.target.value)} placeholder="you@inventra.com"/>
            </div>
            <button className="btn btn-primary recovery-submit" type="submit" disabled={busy || !email.trim()}>
              {busy ? <span className="spinner"/> : "Send recovery code"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
