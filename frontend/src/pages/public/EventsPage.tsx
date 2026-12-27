import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, Clock, Users, Search, Plus, CheckCircle } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { GlassCard } from '../../components/common/GlassCard';
import { Footer } from '../../components/layout/Footer';
import toast from 'react-hot-toast';
import { api } from '../../api/client';

interface CampusEvent {
  id: number;
  title: string;
  category: string;
  description: string;
  date: string;
  time: string;
  location: string;
  capacity: number;
}

export const EventsPage: React.FC = () => {
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [search, setSearch] = useState('');
  const [registeredEvents, setRegisteredEvents] = useState<number[]>([]);

  useEffect(() => {
    api.get('/events')
      .then((res) => {
        const data = res.data;
        if (Array.isArray(data)) {
          setEvents(data);
        }
      })
      .catch((err) => console.error('Failed to fetch events:', err));
  }, []);

  const handleRegister = (eventId: number, eventTitle: string) => {
    if (registeredEvents.includes(eventId)) {
      toast.error('You are already registered for this event');
      return;
    }
    setRegisteredEvents([...registeredEvents, eventId]);
    toast.success(`Successfully registered for "${eventTitle}"!`);
  };

  const filteredEvents = events.filter((ev) =>
    ev.title.toLowerCase().includes(search.toLowerCase()) ||
    ev.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-navy-900 flex flex-col pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-grow">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Campus Events & Activities</h1>
            <p className="text-gray-400 text-sm mt-1">Discover, join, and participate in upcoming campus symposia, workshops, and sports.</p>
          </div>

          <div className="flex items-center space-x-3 w-full md:w-auto">
            <div className="relative flex-grow md:w-80">
              <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search events..."
                className="w-full bg-navy-950 border border-white/10 rounded-xl px-4 py-2.5 pl-10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((ev, index) => {
            const isRegistered = registeredEvents.includes(ev.id);
            return (
              <GlassCard key={ev.id} delay={index * 0.05} className="flex flex-col justify-between">
                <div>
                  <div className="relative h-48 rounded-2xl overflow-hidden mb-6">
                    <img
                      src="https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?w=800&q=80"
                      alt={ev.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-transparent" />
                    <span className="absolute top-4 left-4 text-xs font-semibold bg-blue-500/80 backdrop-blur-md text-white px-3 py-1 rounded-full">
                      {ev.category}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white mb-2">{ev.title}</h3>
                  <p className="text-gray-400 text-sm line-clamp-2 mb-4">{ev.description}</p>

                  <div className="space-y-2 mb-6 text-xs text-gray-300">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-cyan-400" />
                      <span>{ev.date}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Clock className="w-4 h-4 text-cyan-400" />
                      <span>{ev.time}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-4 h-4 text-cyan-400" />
                      <span>{ev.location}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Users className="w-4 h-4 text-cyan-400" />
                      <span>Capacity: {ev.capacity} students</span>
                    </div>
                  </div>
                </div>

                <Button
                  primary={!isRegistered}
                  outline={isRegistered}
                  className="w-full justify-center"
                  onClick={() => handleRegister(ev.id, ev.title)}
                >
                  {isRegistered ? (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2 text-cyan-400" /> Registered
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 mr-2" /> RSVP / Register
                    </>
                  )}
                </Button>
              </GlassCard>
            );
          })}
        </div>
      </div>
      <Footer />
    </div>
  );
};
