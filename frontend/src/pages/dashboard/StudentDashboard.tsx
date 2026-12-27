import React from 'react';
import { Compass, Calendar, Image as ImageIcon, User, Shield, ArrowRight, MapPin, Clock } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { GlassCard } from '../../components/common/GlassCard';
import { Link } from 'react-router-dom';
import { Footer } from '../../components/layout/Footer';

export const StudentDashboard: React.FC = () => {
  const user = localStorage.getItem('user');
  const parsedUser = user ? JSON.parse(user) : null;
  const announcements = [
    { id: 1, title: 'Campus Library Maintenance', body: 'Library will be closed this Saturday for scheduled maintenance.', date: 'Oct 24', type: 'Notice' },
    { id: 2, title: 'Tech Symposium Registration', body: 'Annual Tech Symposium registration now open. Seats are limited.', date: 'Oct 23', type: 'Event' },
  ];
  const upcomingEvents = [
    { id: 1, title: 'Intro to AI Lecture', location: 'Science Hall A101', time: 'Oct 25, 10:00 AM' },
    { id: 2, title: 'Robotics Club Meeting', location: 'Robotics Lab', time: 'Oct 26, 4:00 PM' },
  ];

  const stats = [
    { label: 'Campus Locations Explored', value: '12 of 42', icon: Compass, color: 'bg-blue-500/10 text-blue-400' },
    { label: 'Events Registered', value: '3', icon: Calendar, color: 'bg-cyan-500/10 text-cyan-400' },
    { label: 'Campus Memories Uploaded', value: '5', icon: ImageIcon, color: 'bg-purple-500/10 text-purple-400' },
    { label: 'Student Status', value: parsedUser?.role || 'Student', icon: User, color: 'bg-green-500/10 text-green-400' },
  ];

  const actions = [
    { title: 'Explore Campus Map', subtitle: 'Navigate buildings and facilities', icon: MapPin, href: '/explore', color: 'bg-blue-600/20 text-blue-400' },
    { title: 'Campus Events', subtitle: 'Discover upcoming activities', icon: Calendar, href: '/events', color: 'bg-cyan-500/20 text-cyan-400' },
    { title: 'Campus Gallery', subtitle: 'Share campus memories', icon: ImageIcon, href: '/gallery', color: 'bg-purple-600/20 text-purple-400' },
  ];

  return (
    <div className="min-h-screen bg-navy-900 text-white flex flex-col pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-grow">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Welcome Back, {parsedUser?.name || 'Student'}!</h1>
            <p className="text-gray-400 text-sm mt-1">Your personal campus navigation and discovery hub.</p>
          </div>
          <div className="flex items-center space-x-3">
            <Button outline onClick={() => alert('Profile settings opened')}>
              <User className="w-4 h-4 mr-2" /> Profile
            </Button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((stat) => (
            <GlassCard key={stat.label}>
              <div className="flex justify-between items-start mb-4">
                <div className={`w-10 h-10 rounded-xl ${stat.color} flex items-center justify-center`}>
                  <stat.icon className="w-5 h-5" />
                </div>
              </div>
              <p className="text-xs font-medium text-gray-400 mb-1 uppercase tracking-wider">{stat.label}</p>
              <div className="text-2xl font-bold text-white">{stat.value}</div>
            </GlassCard>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Quick Actions */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-navy-950 rounded-3xl border border-white/10 p-6">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
                <Compass className="w-5 h-5 text-cyan-400" /> Quick Actions
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {actions.map((action) => (
                  <Link key={action.title} to={action.href} className="group flex flex-col items-center p-4 rounded-2xl border border-white/5 hover:border-blue-500/40 hover:bg-blue-500/10 transition-all">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-3 text-cyan-400 group-hover:text-white ${action.color}`}>
                      <action.icon className="w-6 h-6" />
                    </div>
                    <h4 className="text-white font-semibold text-sm mb-1">{action.title}</h4>
                    <p className="text-xs text-gray-400 text-center">{action.subtitle}</p>
                    <ArrowRight className="w-3 h-3 mt-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                ))}
              </div>
            </div>

            {/* Upcoming Events */}
            <div className="bg-navy-950 rounded-3xl border border-white/10 p-6">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
                <Clock className="w-5 h-5 text-cyan-400" /> Upcoming Events
              </h3>
              <div className="space-y-3">
                {upcomingEvents.map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between p-3 rounded-xl bg-navy-900 border border-white/5 hover:border-white/10 transition-colors">
                    <div>
                      <h4 className="text-white font-medium text-sm">{ev.title}</h4>
                      <p className="text-xs text-gray-400">{ev.location}</p>
                    </div>
                    <span className="text-xs font-medium text-cyan-400">{ev.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sidebar: Announcements */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-navy-950 rounded-3xl border border-white/10 p-6 h-fit sticky top-24">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
                <Shield className="w-5 h-5 text-blue-400" /> Announcements
              </h3>
              <div className="space-y-4">
                {announcements.map((ann) => (
                  <div key={ann.id} className="p-4 rounded-xl bg-navy-900 border border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[10px] font-bold uppercase text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded">{ann.type}</span>
                      <span className="text-xs text-gray-500">{ann.date}</span>
                    </div>
                    <h4 className="text-white font-medium text-sm mb-2">{ann.title}</h4>
                    <p className="text-xs text-gray-300 line-clamp-2">{ann.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};
