import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Info, KeyRound } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Logo } from "../components/brand/Logo";
import { api } from "../lib/api";

type Recovery = { challengeId:string; expiresAt:string; resendAvailableAt:string };

function secondsUntil(value:string) {
  return Math.max(0, Math.ceil((new Date(value).getTime() - Date.now()) / 1000));
}

function maskEmail(value:string) {
  const [local,domain] = value.split("@");
  if (!local || !domain) return value;
  return `${local[0]}${local.length > 2 ? "***" + local.at(-1) : "*"}@${domain}`;
}

export function VerifyResetCodePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const routed = location.state as {email?:string; recovery?:Recovery} | null;
  let stored: {email?:string; recovery?:Recovery} | null = null;
  try { stored = JSON.parse(sessionStorage.getItem("inventra_recovery") || "null"); } catch {}
  const state = routed?.email && routed?.recovery ? routed : stored;
  const email = state?.email;
  const [recovery, setRecovery] = useState(state?.recovery);
  const [digits, setDigits] = useState(["","","","","",""]);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [expiry, setExpiry] = useState(recovery ? secondsUntil(recovery.expiresAt) : 0);
  const [resendSeconds, setResendSeconds] = useState(recovery ? secondsUntil(recovery.resendAvailableAt) : 0);
  const inputs = useRef<Array<HTMLInputElement|null>>([]);

  useEffect(() => {
    if (!email || !recovery) navigate("/forgot-password", { replace:true });
  }, [email,recovery,navigate]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (recovery) {
        setExpiry(secondsUntil(recovery.expiresAt));
        setResendSeconds(secondsUntil(recovery.resendAvailableAt));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recovery]);

  if (!email || !recovery) return null;

  const updateDigit = (index:number, value:string) => {
    const clean = value.replace(/\D/g,"").slice(-1);
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (clean && index < 5) inputs.current[index+1]?.focus();
  };

  const paste = (event: React.ClipboardEvent) => {
    event.preventDefault();
    const clean = event.clipboardData.getData("text").replace(/\D/g,"").slice(0,6);
    if (!clean) return;
    setDigits(Array.from({length:6},(_,index)=>clean[index] || ""));
    inputs.current[Math.min(clean.length,5)]?.focus();
  };

  const verify = async (event:React.FormEvent) => {
    event.preventDefault();
    const code = digits.join("");
    if (code.length !== 6 || expiry <= 0) return;
    setBusy(true);
    setError("");
    try {
      const response = await api<{data:{resetToken:string; resetTokenExpiresAt:string}}>("/api/v1/auth/verify-reset-code", {
        method:"POST", body:JSON.stringify({email,challengeId:recovery.challengeId,code}),
      });
      sessionStorage.setItem("inventra_reset",JSON.stringify({email,challengeId:recovery.challengeId,resetToken:response.data.resetToken,
        resetTokenExpiresAt:response.data.resetTokenExpiresAt}));
      navigate("/reset-password", { state:{email,challengeId:recovery.challengeId,resetToken:response.data.resetToken,
        resetTokenExpiresAt:response.data.resetTokenExpiresAt} });
    } catch (err:any) {
      setError(err.message || "The code is invalid or expired.");
      setDigits(["","","","","",""]);
      inputs.current[0]?.focus();
    } finally { setBusy(false); }
  };

  const resendCode = async () => {
    if (resendSeconds > 0) return;
    setResending(true);
    setError("");
    try {
      const response = await api<{data:Recovery}>("/api/v1/auth/resend-reset-code", {
        method:"POST", body:JSON.stringify({email}),
      });
      setRecovery(response.data);
      setDigits(["","","","","",""]);
      inputs.current[0]?.focus();
    } catch (err:any) {
      setError(err.message || "Unable to resend the code.");
    } finally { setResending(false); }
  };

  const formatTime = (value:number) => `${Math.floor(value/60)}:${String(value%60).padStart(2,"0")}`;

  return (
    <main className="auth-shell auth-recovery-shell">
      <div className="auth-recovery-side">
        <Link className="auth-back" to="/forgot-password"><ArrowLeft size={16}/>Change email</Link>
        <section className="auth-card recovery-card" aria-labelledby="verify-title">
          <div className="recovery-brand"><Logo size={40} showTag={false}/></div>
          <div className="recovery-icon"><KeyRound size={22}/></div>
          <h2 id="verify-title">Verify your code</h2>
          <aside className="recovery-notice" role="status" aria-live="polite">
            <Info size={19} aria-hidden="true"/>
            <div>
              <h3>Password recovery requested</h3>
              <p>If the email address you entered is registered with Inventra, a verification code will be sent to your inbox. Please check your inbox and spam folder. If you entered an incorrect email address, you can go back and change it.</p>
            </div>
          </aside>
          <p className="sub">Enter the six-digit code here if you receive one at <strong>{maskEmail(email)}</strong>.</p>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <form onSubmit={verify}>
            <div className="otp-row" onPaste={paste} aria-label="Six-digit recovery code">
              {digits.map((digit,index)=>(
                <input key={index} ref={element=>{inputs.current[index]=element}} className="otp-input"
                  inputMode="numeric" autoComplete={index===0?"one-time-code":"off"} aria-label={`Digit ${index+1}`}
                  maxLength={1} value={digit} onChange={event=>updateDigit(index,event.target.value)}
                  onKeyDown={event=>{if(event.key==="Backspace"&&!digits[index]&&index>0)inputs.current[index-1]?.focus();}}/>
              ))}
            </div>
            <div className="recovery-countdowns">
              <span>{expiry>0 ? `Code expires in ${formatTime(expiry)}` : "Code expired"}</span>
              <button type="button" className="auth-link resend-button" onClick={resendCode} disabled={resendSeconds>0 || resending}>
                {resending ? "Sending..." : resendSeconds>0 ? `Resend in ${formatTime(resendSeconds)}` : "Resend code"}
              </button>
            </div>
            <button className="btn btn-primary recovery-submit" type="submit" disabled={busy || digits.join("").length!==6 || expiry<=0}>
              {busy ? <span className="spinner"/> : "Verify code"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
