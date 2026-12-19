import { useEffect, useState } from "react";
import { HashRouter, Routes, Route, NavLink, Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { api, shrink } from "./api.js";
import { configured, signedInEmail, signOut } from "./auth.js";
import Login from "./Login.jsx";
import { Ngos, NgoRegister, Admin } from "./Ngos.jsx";

const CATEGORIES = ["Blanket", "Sweater", "Jacket", "Other clothing", "Household", "Other"];
const CONDITIONS = ["Brand New", "Unused", "Like New", "Gently Used", "Good"];
const NEW = ["Brand New", "Unused"];
const Options = ({ list }) => list.map((o) => <option key={o}>{o}</option>);

export default function App() {
  const [email, setEmail] = useState(null);
  const [ready, setReady] = useState(!configured);
  useEffect(() => { if (configured) signedInEmail().then((e) => { setEmail(e); setReady(true); }); }, []);
  if (!ready) return null;
  return (
    <HashRouter>
      <div className="snow" aria-hidden="true" />
      <header>
        <Link to="/" className="brand">❄️ WarmConnect</Link>
        <nav>
          <NavLink to="/">Home</NavLink>
          <NavLink to="/discover">Discover</NavLink>
          <NavLink to="/give">Give</NavLink>
          <NavLink to="/ngos">NGOs</NavLink>
          {email
            ? <a href="#/" onClick={() => { signOut(); setEmail(null); }}>Log out ({email})</a>
            : <NavLink to="/login">Log in</NavLink>}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/give" element={configured && !email ? <Navigate to="/login" /> : <Give />} />
          <Route path="/ngos" element={<Ngos />} />
          <Route path="/ngo-signup" element={<NgoRegister />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/login" element={<Login onSignedIn={setEmail} />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <footer>Items are always free. 🧣 <Link to="/ngo-signup">Register your NGO</Link> · <Link to="/admin">Admin</Link></footer>
    </HashRouter>
  );
}

function Home() {
  return (
    <>
      <div className="hero">
        <div>
          <h1>Give what you don’t need. Find what you do.</h1>
          <p>That spare blanket in your cupboard could be someone’s warm night.</p>
          <Link className="btn" to="/give">Donate an item</Link>
          <Link className="btn light" to="/discover">Browse donations</Link>
        </div>
        <div className="quilt">
          {["🛏️", "🧶", "🧥", "👕", "🏠", "🎁"].map((icon, n) => (
            <Link key={icon} to={`/discover?category=${CATEGORIES[n]}`}>
              <span aria-hidden="true">{icon}</span>{CATEGORIES[n]}
            </Link>
          ))}
        </div>
      </div>
      <h2>How it works</h2>
      <ol className="grid">
        <li><h3>List it</h3>Add a photo and a public pickup spot.</li>
        <li><h3>Reserve it</h3>Get a private handover code, held for 48 hours.</li>
        <li><h3>Hand it over</h3>The donor enters the code to confirm.</li>
      </ol>
    </>
  );
}

function Discover() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("Loading donations…");
  const [notice, setNotice] = useState("");
  const [params] = useSearchParams();
  const [f, setF] = useState({ q: "", area: "", category: params.get("category") || "", condition: "", kind: "" });
  const set = (key) => (e) => setF({ ...f, [key]: e.target.value });

  const load = () =>
    api("/items")
      .then((d) => {
        if (!Array.isArray(d)) throw new Error();
        setItems(d);
        setStatus("");
      })
      .catch(() => setStatus("Donations can’t load yet. Check that the backend is set up."));
  useEffect(() => { load(); }, []);

  async function act(path, body, done) {
    try {
      setNotice(done(await api(path, body)));
    } catch (err) { setNotice(err.message); }
    load();
  }

  const shown = items.filter((i) =>
    i.title.toLowerCase().includes(f.q.toLowerCase()) &&
    i.area.toLowerCase().includes(f.area.toLowerCase()) &&
    (!f.category || i.category === f.category) &&
    (!f.condition || i.condition === f.condition) &&
    (!f.kind || NEW.includes(i.condition) === (f.kind === "new")));

  return (
    <>
      <h1>Discover donations</h1>
      <div className="filters">
        <input aria-label="Item name" placeholder="Search items" value={f.q} onChange={set("q")} />
        <input aria-label="Area" placeholder="Area or pincode" value={f.area} onChange={set("area")} />
        <select aria-label="Category" value={f.category} onChange={set("category")}><option value="">All categories</option><Options list={CATEGORIES} /></select>
        <select aria-label="Condition" value={f.condition} onChange={set("condition")}><option value="">Any condition</option><Options list={CONDITIONS} /></select>
        <select aria-label="New or pre-loved" value={f.kind} onChange={set("kind")}><option value="">New and pre-loved</option><option value="new">New</option><option value="loved">Pre-loved</option></select>
      </div>
      {notice && <p className="msg" role="status">{notice}</p>}
      {status && <p className="msg">{status}</p>}
      {!status && !shown.length && <p>Nothing matches yet. Change the filters or <Link to="/give">donate the first item</Link>.</p>}
      <div className="grid">
        {shown.map((i) => (
          <article key={i.id}>
            {i.photo ? <img src={i.photo} alt={i.title} /> : <div className="blank">No photo</div>}
            <h3>{i.title}</h3>
            <p><span className="tag">{i.condition}</span> <span className="tag">{i.category}</span></p>
            <p>{i.description}</p>
            <p>{i.area}. Pickup: {i.pickup}</p>
            {i.status === "available" ? (
              <button onClick={() => act(`/items/${i.id}/reserve`, {}, (r) => `Reserved. Your code is ${r.code}. Note it and show it to the donor within 48 hours.`)}>Request this</button>
            ) : (
              <form onSubmit={(e) => {
                e.preventDefault();
                act(`/items/${i.id}/give`, { code: new FormData(e.target).get("code") }, () => "Marked as collected. Thank you!");
              }}>
                <input name="code" aria-label="Handover code" placeholder="Donor: enter 6-digit code" pattern="[0-9]{6}" required />
                <button>Confirm handover</button>
              </form>
            )}
          </article>
        ))}
      </div>
    </>
  );
}

function Give() {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const go = useNavigate();

  async function donate(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    try {
      data.photo = data.photo.size ? await shrink(data.photo) : "";
      await api("/items", data);
      go("/discover");
    } catch {
      setMsg("Couldn’t list the item. Check the backend and try again.");
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={donate}>
      <h1>Give an item</h1>
      {msg && <p className="msg" role="alert">{msg}</p>}
      <input name="title" placeholder="Item name" required maxLength="60" />
      <textarea name="description" placeholder="Short description, e.g. size and colour" required maxLength="100" />
      <select name="category" aria-label="Category"><Options list={CATEGORIES} /></select>
      <select name="condition" aria-label="Condition"><Options list={CONDITIONS} /></select>
      <input name="area" placeholder="Area and pincode (no home address)" required maxLength="60" />
      <input name="pickup" placeholder="Public pickup spot and time" required maxLength="100" />
      <label>Photo <input name="photo" type="file" accept="image/*" /></label>
      <label><input type="checkbox" required /> It is clean and works well</label>
      <button disabled={busy}>{busy ? "Listing…" : "List item"}</button>
    </form>
  );
}
