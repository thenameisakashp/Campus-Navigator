import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, MessageSquare, Upload } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { GlassCard } from '../../components/common/GlassCard';
import { Footer } from '../../components/layout/Footer';
import toast from 'react-hot-toast';

const MockGallery = [
  { id: 1, title: 'Central Library Sunset', author: 'Alex Johnson', likes: 124, image: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=800&q=80', category: 'Architecture' },
  { id: 2, title: 'Annual Tech Hackathon 2026', author: 'Sarah Connor', likes: 98, image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80', category: 'Events' },
  { id: 3, title: 'Autumn at Campus Gardens', author: 'Michael Brown', likes: 215, image: 'https://images.unsplash.com/photo-1501379303435-ef0a3e7e2196?w=800&q=80', category: 'Nature' },
  { id: 4, title: 'Science & Robotics Laboratory', author: 'Emily Davis', likes: 87, image: 'https://images.unsplash.com/photo-1581092918056-050e52793111?w=800&q=80', category: 'Academics' },
  { id: 5, title: 'Main Auditorium Keynote', author: 'David Wilson', likes: 162, image: 'https://images.unsplash.com/photo-1533294322415-5ffeb9240a04?w=800&q=80', category: 'Events' },
  { id: 6, title: 'Athletics Championship Arena', author: 'Jessica Taylor', likes: 143, image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80', category: 'Sports' },
];

export const GalleryPage: React.FC = () => {
  const [items, setItems] = useState(MockGallery);
  const [liked, setLiked] = useState<number[]>([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Architecture');

  const handleLike = (id: number) => {
    if (liked.includes(id)) {
      setLiked(liked.filter((item) => item !== id));
      setItems(items.map((item) => item.id === id ? { ...item, likes: item.likes - 1 } : item));
    } else {
      setLiked([...liked, id]);
      setItems(items.map((item) => item.id === id ? { ...item, likes: item.likes + 1 } : item));
      toast.success('Liked photo!');
    }
  };

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    const newItem = {
      id: items.length + 1,
      title: title || 'Campus Memory',
      author: 'Current User',
      likes: 1,
      image: 'https://images.unsplash.com/photo-1541339907198-e08952cbbd49?w=800&q=80',
      category,
    };
    setItems([newItem, ...items]);
    setShowUploadModal(false);
    setTitle('');
    toast.success('Campus memory uploaded successfully!');
  };

  return (
    <div className="min-h-screen bg-navy-900 flex flex-col pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-grow">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Campus Memories & Gallery</h1>
            <p className="text-gray-400 text-sm mt-1">Explore and share cinematic snapshots of campus life and architecture.</p>
          </div>

          <Button primary onClick={() => setShowUploadModal(true)}>
            <Upload className="w-4 h-4 mr-2" /> Upload Memory
          </Button>
        </div>

        {/* Masonry / Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item, index) => {
            const isLiked = liked.includes(item.id);
            return (
              <GlassCard key={item.id} delay={index * 0.05} className="group overflow-hidden p-0">
                <div className="relative h-64 overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-transparent to-transparent" />
                  <span className="absolute top-4 left-4 text-xs font-semibold bg-navy-950/80 backdrop-blur-md text-cyan-400 px-3 py-1 rounded-full border border-white/10">
                    {item.category}
                  </span>
                </div>

                <div className="p-6">
                  <h3 className="text-lg font-bold text-white mb-1">{item.title}</h3>
                  <p className="text-xs text-gray-400 mb-4">Uploaded by {item.author}</p>

                  <div className="flex justify-between items-center pt-4 border-t border-white/10">
                    <button
                      onClick={() => handleLike(item.id)}
                      className={`flex items-center space-x-1.5 text-xs font-medium transition-colors ${
                        isLiked ? 'text-red-500' : 'text-gray-400 hover:text-red-400'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isLiked ? 'fill-red-500' : ''}`} />
                      <span>{item.likes}</span>
                    </button>

                    <div className="flex items-center space-x-1.5 text-xs text-gray-400">
                      <MessageSquare className="w-4 h-4" />
                      <span>Comments</span>
                    </div>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>

        {/* Upload Modal */}
        {showUploadModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-navy-950 border border-white/10 p-6 rounded-3xl max-w-md w-full shadow-2xl"
            >
              <h3 className="text-xl font-bold text-white mb-4">Upload Campus Memory</h3>
              <form onSubmit={handleUpload} className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-gray-300">Memory Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Graduation Day at Quad"
                    className="w-full bg-navy-900 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400 mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-300">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-navy-900 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 mt-1"
                  >
                    <option value="Architecture">Architecture</option>
                    <option value="Events">Events</option>
                    <option value="Nature">Nature</option>
                    <option value="Academics">Academics</option>
                    <option value="Sports">Sports</option>
                  </select>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <Button outline onClick={() => setShowUploadModal(false)}>Cancel</Button>
                  <Button primary type="submit">Upload</Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};
