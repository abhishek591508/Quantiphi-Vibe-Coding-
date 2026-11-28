import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function onLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <header className="topbar">
      <Link to="/" className="brand">Travel Planner</Link>
      <div className="topbar-user">
        <span>{user?.name}</span>
        <button type="button" className="btn ghost" onClick={onLogout}>Log out</button>
      </div>
    </header>
  );
}
