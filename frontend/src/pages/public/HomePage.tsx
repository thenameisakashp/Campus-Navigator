import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Compass, MapPin, Calendar, Image as ImageIcon, Clock, Play, ChevronRight } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { GlassCard } from '../../components/common/GlassCard';
import { Footer } from '../../components/layout/Footer';

const DemoImages = {
  library: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=800&q=80',
  lab: 'https://images.unsplash.com/photo-1581092918056-050e52793111?w=800&q=80',
  cafeteria: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80',
  gym: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80',
  auditorium: 'https://images.unsplash.com/photo-1533294322415-5ffeb9240a04?w=800&q=80',
  garden: 'https://images.unsplash.com/photo-1501379303435-ef0a3e7e2196?w=800&q=80',
};

export const HomePage: React.FC = () => {
  const navItems = [
    { name: 'Campus Library', category: 'Library', image: DemoImages.library },
    { name: 'Science Laboratory', category: 'Laboratory', image: DemoImages.lab },
    { name: 'Campus Cafeteria', category: 'Canteen', image: DemoImages.cafeteria },
    { name: 'Athletics Center', category: 'Sports', image: DemoImages.gym },
    { name: 'Main Auditorium', category: 'Auditorium', image: DemoImages.auditorium },
    { name: 'Central Garden', category: 'Garden', image: DemoImages.garden },
  ];

  const categories = [
    { name: 'Academic Buildings', icon: Compass },
    { name: 'Departments', icon: MapPin },
    { name: 'Libraries', icon: ImageIcon },
    { name: 'Laboratories', icon: Clock },
    { name: 'Hostels', icon: Play },
    { name: 'Canteens', icon: ChevronRight },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Hero Section */}
      <section className="relative h-[90vh] w-full overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1541339907198-e08952cbbd49?w=1920&q=80"
            alt="Campus"
            className="w-full h-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-navy-950/90 via-navy-900/80 to-navy-800/60" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col items-center justify-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm mb-8"
          >
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-sm font-medium text-blue-300">Live Campus Map • 42 Buildings Active</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl font-bold tracking-tight mb-6 leading-tight"
          >
            Your Campus.<br className="hidden md:block" />
            Every Corner.<br className="hidden md:block" />
            <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">One Destination.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg md:text-xl text-gray-300 mb-10 max-w-2xl leading-relaxed px-4"
          >
            Explore your campus with intelligent navigation, discover events, capture memories, and navigate every corner of campus life with precision.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            <Button primary size="lg" asChild className="w-full sm:w-auto">
              <Link to="/explore">
                Explore Campus
                <Compass className="ml-2 w-5 h-5" />
              </Link>
            </Button>
            <Button outline size="lg" asChild className="w-full sm:w-auto">
              <Link to="/events">
                Discover Events <Calendar className="ml-2 w-5 h-5" />
              </Link>
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-12 animate-bounce"
          >
            <Link to="/explore" className="flex items-center space-x-2 text-cyan-400 font-medium text-sm hover:text-cyan-300 transition-colors">
              Scroll to explore <ChevronRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Floating Campus Cards */}
      <section className="relative z-10 py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-end mb-12">
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-white">Campus Highlights</h2>
              <p className="text-gray-400">Discover our most visited campus destinations.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {navItems.map((item, index) => (
              <GlassCard key={item.name} delay={index * 0.1}>
                <div className="relative h-48 rounded-2xl overflow-hidden mb-6 group">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-1">{item.name}</h3>
                <p className="text-blue-300 text-xs font-medium tracking-wide uppercase">{item.category}</p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-navy-850">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-white text-center mb-12">Explore by Category</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((cat, index) => (
              <motion.div
                key={cat.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
                className="group flex flex-col items-center justify-center p-6 rounded-2xl bg-navy-900 border border-white/5 hover:border-blue-500/40 hover:bg-navy-800/50 transition-all cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center mb-3 text-blue-400 group-hover:text-cyan-400 transition-colors">
                  <cat.icon className="w-6 h-6" />
                </div>
                <span className="text-sm font-medium text-white text-center">{cat.name}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Events Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-end mb-10 gap-4">
            <div>
              <h2 className="text-3xl font-bold text-white">Campus Events</h2>
              <p className="text-gray-400 text-sm mt-2">Stay updated with upcoming campus activities.</p>
            </div>
            <Link to="/events" className="text-blue-400 font-medium text-sm hover:text-cyan-300 transition-colors flex items-center space-x-1">
              View All Events <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <GlassCard key={i} className="hover:border-blue-500/50 transition-all">
                <div className="h-48 rounded-2xl overflow-hidden mb-6">
                  <img src={DemoImages.auditorium} alt="Event" className="w-full h-full object-cover" loading="lazy" />
                  <div className="absolute inset-0 bg-black/40" />
                </div>
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-medium bg-blue-500/10 text-blue-300 px-2 py-1 rounded-md">Tech Event</span>
                  <span className="text-xs font-medium text-cyan-400">Oct 24</span>
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">Annual Tech Symposium 2026</h3>
                <p className="text-gray-400 text-sm mb-4 line-clamp-2">Join us for the biggest technical festival of the year featuring keynotes, workshops, and hackathons.</p>
                <Link to="/events" className="text-sm font-medium text-cyan-400 hover:text-blue-300 transition-colors flex items-center space-x-1">
                  View Details <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 to-cyan-500/20 pointer-events-none" />
        <div className="relative max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Ready to Explore?</h2>
          <p className="text-gray-300 mb-8 text-lg">Join thousands of students navigating campus life with ease.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button primary size="lg" asChild className="w-full sm:w-auto">
              <Link to="/register">Get Started Free</Link>
            </Button>
            <Button outline size="lg" className="w-full sm:w-auto">Explore Campus Map</Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};
