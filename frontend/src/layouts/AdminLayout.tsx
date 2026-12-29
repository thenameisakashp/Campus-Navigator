import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '../components/layout/Sidebar';

export const AdminLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-navy-900 text-white relative">
      {/* Sidebar - visible on desktop */}
      <Sidebar />

      {/* Main content area, offset by sidebar width */}
      <main className="flex-1 pl-64 p-4 md:p-8 overflow-y-auto h-screen">
        <div className="max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
