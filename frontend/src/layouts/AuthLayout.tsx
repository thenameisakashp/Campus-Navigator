import React from 'react';
import { Outlet } from 'react-router-dom';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-navy-900 via-navy-800 to-navy-900 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-navy-950/80 backdrop-blur-lg border border-white/10 p-8 rounded-2xl shadow-2xl shadow-blue-500/10">
        <Outlet />
      </div>
    </div>
  );
};
