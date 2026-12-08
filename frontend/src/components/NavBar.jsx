import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, customer, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          SwiftParcel
        </Link>

        <nav className="navbar-links" aria-label="Main navigation">
          {!token && (
            <NavLink to="/" className="nav-link">
              Log in
            </NavLink>
          )}

          {token && role === 'customer' && (
            <>
              <NavLink to="/book" className="nav-link">
                Book a parcel
              </NavLink>
              <NavLink to="/my-parcels" className="nav-link">
                My parcels
              </NavLink>
            </>
          )}

          {token && role === 'agent' && (
            <NavLink to="/agent" className="nav-link">
              Agent panel
            </NavLink>
          )}
        </nav>

        {token && (
          <div className="navbar-user">
            <span className="user-name">{customer?.name}</span>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
