import React from 'react';
import { Compass, Heart, Shield } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-navy-950 border-t border-white/10 pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center">
                <Compass className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-white to-cyan-400 bg-clip-text text-transparent">
                Campus Navigator
              </span>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed">
              Your Campus. Every Corner. One Destination. Experience your campus with intelligence, precision, and cinematic beauty.
            </p>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-4 text-sm tracking-wider uppercase">Navigation</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><a href="/explore" className="hover:text-cyan-400 transition-colors">Explore Map</a></li>
              <li><a href="/events" className="hover:text-cyan-400 transition-colors">Campus Events</a></li>
              <li><a href="/gallery" className="hover:text-cyan-400 transition-colors">Memories Gallery</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-4 text-sm tracking-wider uppercase">Account</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><a href="/login" className="hover:text-cyan-400 transition-colors">Sign In</a></li>
              <li><a href="/register" className="hover:text-cyan-400 transition-colors">Create Account</a></li>
              <li><a href="/dashboard" className="hover:text-cyan-400 transition-colors">Student Dashboard</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-4 text-sm tracking-wider uppercase">System & Security</h4>
            <div className="flex items-center space-x-2 text-xs text-gray-400 bg-navy-900/80 p-3 rounded-xl border border-white/5">
              <Shield className="w-4 h-4 text-cyan-400" />
              <span>Role-Based Secure Access & Encrypted JWT Sessions</span>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-500">
          <p>&copy; {new Date().getFullYear()} Campus Navigator Ecosystem. All rights reserved.</p>
          <p className="flex items-center space-x-1 mt-4 sm:mt-0">
            <span>Crafted with</span>
            <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" />
            <span>for intelligent campus exploration</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
