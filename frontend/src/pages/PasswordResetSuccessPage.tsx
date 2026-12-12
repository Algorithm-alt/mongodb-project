import { Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "../components/brand/Logo";

export function PasswordResetSuccessPage() {
  return (
    <main className="auth-shell auth-recovery-shell">
      <div className="auth-recovery-side">
        <section className="auth-card recovery-card recovery-success" aria-labelledby="success-title">
          <div className="recovery-brand"><Logo size={40} showTag={false}/></div>
          <div className="success-icon"><Check size={28}/></div>
          <h2 id="success-title">Password reset successful</h2>
          <p className="sub">Your password has been changed and previous sessions have been signed out.</p>
          <Link className="btn btn-primary recovery-submit" to="/login">Back to sign in</Link>
        </section>
      </div>
    </main>
  );
}
