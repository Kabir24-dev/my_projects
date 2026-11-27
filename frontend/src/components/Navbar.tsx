import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="navbar">
      <Link to="/products" className="brand">🛍️ My Store</Link>
      <div className="nav-right">
        <span>👤 {user?.username}</span>
        <button className="btn btn-outline" onClick={logout}>Logout</button>
      </div>
    </nav>
  );
}