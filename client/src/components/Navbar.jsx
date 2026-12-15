import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, User as UserIcon, Menu, UtensilsCrossed } from 'lucide-react';
import Button from './Button';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="glass-dark border-b border-white/10 sticky top-0 z-40 px-6 py-3.5 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        {user && (
          <button
            onClick={onToggleSidebar}
            className="md:hidden text-cream/70 hover:text-cream p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Toggle sidebar"
          >
            <Menu size={20} />
          </button>
        )}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-burgundy-700 to-saffron-500 flex items-center justify-center shadow-glow-amber">
            <UtensilsCrossed size={16} className="text-cream" />
          </div>
          <span className="text-xl font-bold font-display tracking-tight text-cream">
            Dine<span className="text-gold-400">Flow</span>
          </span>
        </Link>
      </div>

      <div className="flex items-center space-x-4">
        {user ? (
          <>
            <Link
              to="/profile"
              className="flex items-center space-x-2 text-sm text-cream/85 hover:text-gold-400 transition-colors"
            >
              <div className="h-8 w-8 rounded-full bg-burgundy-700/30 border border-gold-400/30 flex items-center justify-center text-gold-400">
                <UserIcon size={16} />
              </div>
              <span className="hidden sm:inline font-semibold">{user.name}</span>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="flex items-center space-x-1.5 border-white/20 text-cream/85 hover:bg-white/10"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </>
        ) : (
          <div className="space-x-3">
            <Link
              to="/login"
              className="text-sm font-medium text-cream/85 hover:text-gold-400 transition-colors"
            >
              Sign In
            </Link>
            <Link to="/register">
              <Button size="sm">Create Account</Button>
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
