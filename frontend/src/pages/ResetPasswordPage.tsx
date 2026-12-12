import { useEffect, useState } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { Logo } from "../components/brand/Logo";
import { api } from "../lib/api";

export function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const routed = location.state as {email?:string;challengeId?:string;resetToken?:string;resetTokenExpiresAt?:string}|null;
  let stored: typeof routed = null;
  try { stored = JSON.parse(sessionStorage.getItem("inventra_reset") || "null"); } catch {}
  const state = routed?.email && routed?.resetToken ? routed : stored;
  const [password,setPassword] = useState("");
  const [confirm,setConfirm] = useState("");
  const [visible,setVisible] = useState(false);
  const [confirmVisible,setConfirmVisible] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [remaining,setRemaining] = useState(state?.resetTokenExpiresAt ? Math.max(0,Math.ceil((new Date(state.resetTokenExpiresAt).getTime()-Date.now())/1000)) : 0);

  useEffect(()=>{if(!state?.email||!state?.challengeId||!state?.resetToken)navigate("/forgot-password",{replace:true});},[state,navigate]);
  useEffect(()=>{const timer=window.setInterval(()=>{if(state?.resetTokenExpiresAt)setRemaining(Math.max(0,Math.ceil((new Date(state.resetTokenExpiresAt).getTime()-Date.now())/1000)));},1000);return()=>window.clearInterval(timer);},[state]);
  if(!state?.email||!state?.challengeId||!state?.resetToken)return null;

  const valid = password.length>=8 && password.length<=256 && password===confirm;
  const submit=async(event:React.FormEvent)=>{
    event.preventDefault();
    if(!valid||remaining<=0)return;
    setBusy(true);
    setError("");
    try{
      await api<{data:{changed:boolean}}>("/api/v1/auth/reset-password",{
        method:"POST",
        body:JSON.stringify({email:state.email,challengeId:state.challengeId,resetToken:state.resetToken,newPassword:password,confirmPassword:confirm}),
      });
      navigate("/password-reset-success",{replace:true});
    }catch(err:any){
      setError(err.message||"Unable to reset your password.");
    }finally{setBusy(false);}
  };

  const formatTime=(value:number)=>`${Math.floor(value/60)}:${String(value%60).padStart(2,"0")}`;
  return(
    <main className="auth-shell auth-recovery-shell">
      <div className="auth-recovery-side">
        <section className="auth-card recovery-card" aria-labelledby="reset-title">
          <div className="recovery-brand"><Logo size={40} showTag={false}/></div>
          <div className="recovery-icon"><LockKeyhole size={22}/></div>
          <h2 id="reset-title">Create a new password</h2>
          <p className="sub">Choose a strong password you haven’t used before.</p>
          {error&&<div className="auth-error" role="alert">{error}</div>}
          <form onSubmit={submit}>
            <div className="field">
              <label className="label" htmlFor="new-password">New password</label>
              <div className="password-control">
                <input id="new-password" className="input" type={visible?"text":"password"} autoComplete="new-password"
                  required maxLength={256} value={password} onChange={event=>setPassword(event.target.value)}
                  placeholder="Enter at least 8 characters"/>
                <button type="button" className="password-toggle" onClick={()=>setVisible(value=>!value)}
                  aria-label={visible?"Hide password":"Show password"}>{visible?<EyeOff size={17}/>:<Eye size={17}/>}</button>
              </div>
              <div className="password-meter"><span className={password.length>=8?"valid":""}>8+ characters</span><span className={password===confirm&&confirm.length>0?"valid":""}>Passwords match</span></div>
            </div>
            <div className="field">
              <label className="label" htmlFor="confirm-password">Confirm password</label>
              <div className="password-control">
                <input id="confirm-password" className="input" type={confirmVisible?"text":"password"} autoComplete="new-password"
                  required maxLength={256} value={confirm} onChange={event=>setConfirm(event.target.value)}
                  placeholder="Re-enter your password"/>
                <button type="button" className="password-toggle" onClick={()=>setConfirmVisible(value=>!value)}
                  aria-label={confirmVisible?"Hide confirmation password":"Show confirmation password"}>{confirmVisible?<EyeOff size={17}/>:<Eye size={17}/>}</button>
              </div>
            </div>
            <div className="recovery-countdowns reset-expiry">
              <span>{remaining>0?`Reset link expires in ${formatTime(remaining)}`:"Reset authorization expired"}</span>
            </div>
            <button className="btn btn-primary recovery-submit" type="submit" disabled={busy||!valid||remaining<=0}>
              {busy?<span className="spinner"/>:"Reset password"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
