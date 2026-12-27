import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, MapPin, Calendar, Image as ImageIcon, User, LogIn } from 'lucide-react';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-navy-950/80 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center space-x-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/30 group-hover:scale-105 transition-transform">
            <Compass className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-blue-100 to-cyan-400 bg-clip-text text-transparent">
            Campus Navigator
          </span>
        </Link>

        <div className="hidden md:flex items-center space-x-8">
          <Link to="/explore" className="text-gray-300 hover:text-cyan-400 transition-colors flex items-center space-x-1.5 text-sm font-medium">
            <MapPin className="w-4 h-4" />
            <span>Explore Map</span>
          </Link>
          <Link to="/events" className="text-gray-300 hover:text-cyan-400 transition-colors flex items-center space-x-1.5 text-sm font-medium">
            <Calendar className="w-4 h-4" />
            <span>Events</span>
          </Link>
          <Link to="/gallery" className="text-gray-300 hover:text-cyan-400 transition-colors flex items-center space-x-1.5 text-sm font-medium">
            <ImageIcon className="w-4 h-4" />
            <span>Gallery</span>
          </Link>
        </div>

        <div className="flex items-center space-x-4">
          {token ? (
            <>
              <Link to="/dashboard" className="px-4 py-2 rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-400 hover:bg-blue-600/30 transition-all text-sm font-medium flex items-center space-x-2">
                <User className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
              <button onClick={handleLogout} className="px-4 py-2 rounded-lg bg-red-600/20 border border-red-500/30 text-red-400 hover:bg-red-600/30 transition-all text-sm font-medium">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-4 py-2 rounded-lg text-gray-300 hover:text-white transition-all text-sm font-medium flex items-center space-x-1.5">
                <LogIn className="w-4 h-4" />
                <span>Login</span>
              </Link>
              <Link to="/register" className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-medium text-sm shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-[1.02] transition-all">
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};
