import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "./api.js";

const upiLink = (n, amount) =>
  `upi://pay?pa=${encodeURIComponent(n.upi)}&pn=${encodeURIComponent(n.name)}&cu=INR&tn=WarmConnect${amount ? `&am=${amount}` : ""}`;

export function Ngos() {
  const [ngos, setNgos] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api("/ngos").then(setNgos).catch(() => setErr("NGOs can’t load yet. Check the backend.")); }, []);

  return (
    <>
      <h1>Verified NGOs 🧣</h1>
      <p>Donations go straight from your UPI app to the NGO. WarmConnect never touches your money. Only NGOs checked by our admin appear here.</p>
      {err && <p className="msg">{err}</p>}
      {ngos && !ngos.length && <p>No verified NGOs yet. <Link to="/ngo-signup">Register yours</Link>.</p>}
      <div className="grid">
        {(ngos || []).map((n) => (
          <article key={n.id}>
            <h3>{n.name} <span className="tag">Verified ✓</span></h3>
            <p>{n.city}</p>
            <p>{n.about}</p>
            <p>Donate: {[100, 500, 1000].map((a) => <a key={a} className="btn" href={upiLink(n, a)}>₹{a}</a>)}
              <a className="btn light dark" href={upiLink(n)}>Other</a></p>
            <p className="small">On a computer, pay to UPI ID <b>{n.upi}</b> from your phone.</p>
          </article>
        ))}
      </div>
    </>
  );
}

export function NgoRegister() {
  const [msg, setMsg] = useState("");
  async function submit(e) {
    e.preventDefault();
    try {
      await api("/ngos", Object.fromEntries(new FormData(e.target)));
      e.target.reset();
      setMsg("Thank you! Our admin will check your details before you appear publicly.");
    } catch (err) { setMsg(err.message); }
  }
  return (
    <form className="panel" onSubmit={submit}>
      <h1>Register your NGO</h1>
      {msg && <p className="msg" role="status">{msg}</p>}
      <input name="name" placeholder="Organisation name" required maxLength="80" />
      <input name="city" placeholder="City" required maxLength="60" />
      <textarea name="about" placeholder="What do you do, and what do you need this winter?" required maxLength="300" />
      <input name="upi" placeholder="Organisation UPI ID, e.g. name@bank" required maxLength="60" />
      <input name="contact" type="email" placeholder="Contact email (admin only)" required maxLength="100" />
      <input name="proof" placeholder="Registration number or website (admin only)" required maxLength="200" />
      <button>Submit for verification</button>
    </form>
  );
}

export function Admin() {
  const [key, setKey] = useState("");
  const [list, setList] = useState(null);
  const [msg, setMsg] = useState("");
  const headers = { "x-admin-key": key };

  const load = () => api("/admin/ngos", null, headers).then((d) => { setList(d); setMsg(""); }).catch((e) => { setList(null); setMsg(e.message); });
  const decide = (id, verdict) => api(`/admin/ngos/${id}/${verdict}`, {}, headers).then(load).catch((e) => setMsg(e.message));

  if (!list)
    return (
      <form className="panel" onSubmit={(e) => { e.preventDefault(); load(); }}>
        <h1>Admin 🔐</h1>
        {msg && <p className="msg" role="alert">{msg}</p>}
        <input type="password" placeholder="Admin key" value={key} onChange={(e) => setKey(e.target.value)} required />
        <button>Open dashboard</button>
      </form>
    );

  return (
    <>
      <h1>Verify NGOs</h1>
      {msg && <p className="msg">{msg}</p>}
      <div className="grid">
        {list.map((n) => (
          <article key={n.id}>
            <h3>{n.name} <span className="tag">{n.status}</span></h3>
            <p>{n.city}. {n.about}</p>
            <p className="small">UPI: {n.upi}<br />Contact: {n.contact}<br />Proof: {n.proof}</p>
            <button onClick={() => decide(n.id, "verify")}>Verify</button>
            <button className="light dark" onClick={() => decide(n.id, "reject")}>Reject</button>
          </article>
        ))}
      </div>
    </>
  );
}
