import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { configured, signUp, confirm, signIn } from "./auth.js";

export default function Login({ onSignedIn }) {
  const [mode, setMode] = useState("login"); // login | signup | confirm
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const go = useNavigate();

  if (!configured)
    return <div className="panel"><h1>Login</h1><p className="msg">Login is not set up yet. Add your Cognito IDs to the .env file (see GUIDE.md).</p></div>;

  async function submit(e) {
    e.preventDefault();
    const { email, password, code } = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    setMsg("");
    try {
      if (mode === "signup") {
       const username = await signUp(email, password);
       sessionStorage.setItem("pendingUser", username);
        setMode("confirm");
        setMsg("We emailed you a code. Enter it below.");
      } else if (mode === "confirm") {
       await confirm(sessionStorage.getItem("pendingUser"), code);
        setMode("login");
        setMsg("Email confirmed. You can log in now.");
      } else {
        await signIn(email, password);
        onSignedIn(email);
        go("/discover");
      }
    } catch (err) { setMsg(err.message || "Something went wrong."); }
    setBusy(false);
  }

  return (
    <form className="panel" onSubmit={submit} key={mode}>
      <h1>{mode === "signup" ? "Create account" : mode === "confirm" ? "Confirm email" : "Welcome back"}</h1>
      {msg && <p className="msg" role="alert">{msg}</p>}
      {mode !== "confirm" && <>
        <input name="email" type="email" placeholder="Email" autoComplete="email" required />
        <input name="password" type="password" placeholder="Password (8+ characters)" minLength="8" autoComplete={mode === "signup" ? "new-password" : "current-password"} required />
      </>}
      {mode === "confirm" && <input name="code" inputMode="numeric" placeholder="6-digit code" required />}
      <button disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Sign up" : mode === "confirm" ? "Confirm" : "Log in"}</button>
      {mode === "login" && <p>New here? <a href="#/login" onClick={(e) => { e.preventDefault(); setMode("signup"); }}>Create an account</a></p>}
      {mode === "signup" && <p>Have an account? <a href="#/login" onClick={(e) => { e.preventDefault(); setMode("login"); }}>Log in</a></p>}
    </form>
  );
}
