import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";

export function AuthScreen({ title, lede, children, alternate }) {
  const { user, loading } = useAuth();
  const [health, setHealth] = useState("Checking the API…");

  useEffect(() => {
    api.health()
      .then((data) => {
        setHealth(`API is up. Database: ${data.mongo}. Places: ${data.places}. Assistant: ${data.assistant}.`);
      })
      .catch(() => setHealth("API is not reachable. Start the server on port 5000."));
  }, []);

  if (loading) return <p className="page-note">Checking your session…</p>;
  if (user) return <Navigate to="/" replace />;

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <p className="mark">Travel Planner</p>
        <h1>{title}</h1>
        <p className="lede">{lede}</p>
        {children}
        <p className="switch-auth">{alternate}</p>
      </section>
      <p className="health">{health}</p>
    </main>
  );
}

export function Login() {
  const { login } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await login({
        email: form.get("email"),
        password: form.get("password"),
      });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthScreen
      title="Welcome back"
      lede="Your trips, pins, and budget stay on this account."
      alternate={<>New here? <Link to="/register">Create an account</Link></>}
    >
      {error && <p className="banner" role="alert">{error}</p>}
      <form className="stack-form" onSubmit={onSubmit}>
        <label className="field">
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field">
          <span>Password</span>
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button className="btn primary" type="submit" disabled={busy}>{busy ? "Signing in…" : "Log in"}</button>
      </form>
    </AuthScreen>
  );
}

export function Register() {
  const { register } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await register({
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password"),
      });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthScreen
      title="Create your account"
      lede="A trip is private to the person who made it."
      alternate={<>Already registered? <Link to="/login">Log in</Link></>}
    >
      {error && <p className="banner" role="alert">{error}</p>}
      <form className="stack-form" onSubmit={onSubmit}>
        <label className="field">
          <span>Name</span>
          <input name="name" autoComplete="name" required />
        </label>
        <label className="field">
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field">
          <span>Password</span>
          <input name="password" type="password" autoComplete="new-password" minLength={8} required />
        </label>
        <button className="btn primary" type="submit" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
      </form>
    </AuthScreen>
  );
}
