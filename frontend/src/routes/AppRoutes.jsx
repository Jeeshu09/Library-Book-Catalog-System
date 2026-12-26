import {
  NavLink,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom';

import Footer from '../components/common/Footer';
import ServerStatusBanner from '../components/common/ServerStatusBanner';
import TopLoadingBar from '../components/common/TopLoadingBar';
import { useAuth } from '../context/useAuth';
import Admin from '../pages/Admin';
import BookDetails from '../pages/BookDetails';
import Books from '../pages/Books';
import Dashboard from '../pages/Dashboard';
import Login from '../pages/Login';
import Register from '../pages/Register';
import AdminRoute from './AdminRoute';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const linkStyle = ({ isActive }) =>
    "px-3 py-2 rounded-lg font-medium transition " +
    (isActive
      ? "bg-indigo-100 text-indigo-800"
      : "text-slate-600 hover:bg-slate-100");

  return (
    <header className="bg-white border-b sticky top-0 z-40">
      <nav aria-label="Main navigation"
        className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">

        <NavLink to={isAuthenticated ? "/books" : "/login"}
          className="flex items-center gap-2 font-bold text-indigo-950">
          <span className="bg-indigo-600 text-white rounded-lg px-3 py-2"
            aria-hidden="true">LC</span>
          Library Catalog
        </NavLink>

        <div className="flex flex-wrap items-center gap-1 text-sm">
          {isAuthenticated ? (
            <>
              <NavLink className={linkStyle} to="/books">Books</NavLink>
              <NavLink className={linkStyle} to="/dashboard">My Library</NavLink>

              {user?.role === "admin" && (
                <NavLink className={linkStyle} to="/admin">Admin</NavLink>
              )}

              <button
                className="border border-slate-300 rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"
                onClick={() => {
                  logout();
                  navigate("/login");
                }}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink className={linkStyle} to="/login">Sign in</NavLink>
              <NavLink className={linkStyle} to="/register">Register</NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default function AppRoutes() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <TopLoadingBar />
      <ServerStatusBanner />
      <Navbar />
      <main className="max-w-6xl mx-auto w-full px-4 py-6 flex-1">
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/books" element={<ProtectedRoute><Books /></ProtectedRoute>} />
          <Route path="/books/:id" element={<ProtectedRoute><BookDetails /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}