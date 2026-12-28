import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Heart, MessageSquare, Image as ImageIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '../../components/common/Button';
import { GlassCard } from '../../components/common/GlassCard';
import { Footer } from '../../components/layout/Footer';
import { api } from '../../api/client';
import toast from 'react-hot-toast';

interface Comment {
  id: number;
  user_id: number;
  username: string;
  full_name: string;
  content: string;
  created_at: string;
}

interface GallerySubmission {
  id: number;
  user_id: number;
  username: string;
  full_name: string;
  image_url: string;
  title: string;
  description: string;
  category: string;
  status: string;
  submitted_at: string;
  like_count: number;
  comment_count: number;
}

interface UploadFormData {
  title: string;
  description: string;
  category: string;
  event_id: number | null;
}

export const GalleryPage: React.FC = () => {
  const [items, setItems] = useState<GallerySubmission[]>([]);
  const [liked, setLiked] = useState<Set<number>>(new Set());
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Architecture');
  const [eventId, setEventId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();
  const uploadInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadGallery();
  }, [search, selectedCategory, page]);

  const loadGallery = async () => {
    setLoading(true);
    try {
      const res = await api.get('/gallery/', {
        params: {
          search,
          category: selectedCategory,
          page,
          per_page: perPage,
        },
      });
      const data = res.data;
      setItems(data.submissions);
      setTotal(data.total);
      // Update likes state based on current items
      const newLiked = new Set<number>();
      data.submissions.forEach((s: any) => {
        if (s.like_count > 0) newLiked.add(s.id);
      });
      setLiked(newLiked);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to load gallery');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initialize liked set from first load
    loadGallery();
  }, []);

  const handleLike = (id: number) => {
    setLiked(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
        return newSet;
      }
      newSet.add(id);
      return newSet;
    });
    try {
      api.post(`/gallery/${id}/like`)
        .then((res: any) => {
          // Update like count for the specific item
          setItems(prev =>
            prev.map((s: any) =>
              s.id === id ? { ...s, like_count: res.data.liked ? s.like_count + 1 : s.like_count - 1 } : s
            )
          );
        })
        .catch((err: any) => {
          toast.error(err.response?.data?.error || 'Like failed');
          // Revert state
          setLiked(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) newSet.delete(id);
            return newSet;
          });
        });
    } catch (e) {
      setLiked(prev => {
        const newSet = new Set(prev);
        if (newSet.has(id)) newSet.delete(id);
        return newSet;
      });
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('title', title || 'Campus Memory');
      formData.append('description', description);
      formData.append('category', category);
      if (eventId) formData.append('event_id', String(eventId));
      const file = uploadInputRef.current?.files?.[0];
      if (file) {
        formData.append('image', file);
      }

      const res = await api.post('/gallery/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.data.msg || 'Upload created successfully!');
      setShowUploadModal(false);
      setTitle('');
      setDescription('');
      setCategory('Architecture');
      setEventId(null);
      if (uploadInputRef.current) uploadInputRef.current.value = '';
      loadGallery();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this submission?')) return;
    try {
      await api.delete(`/gallery/${id}`);
      toast.success('Submission deleted');
      setItems(prev => prev.filter((s: any) => s.id !== id));
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  const handleCommentAdd = async (submissionId: number) => {
    const content = window.prompt('Enter your comment:');
    if (!content || content.trim() === '') return;
    try {
      const res = await api.post(`/gallery/${submissionId}/comments`, { content });
      toast.success('Comment added!');
      // Refresh comments by reloading the submission
      // We'll just show the updated like count approach
      loadGallery();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to add comment');
    }
  };

  const handleCommentDelete = async (commentId: number) => {
    if (!confirm('Delete this comment?')) return;
    try {
      await api.delete(`/api/gallery/comments/${commentId}`);
      toast.success('Comment deleted');
      loadGallery();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  return (
    <div className="min-h-screen bg-navy-900 flex flex-col pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-grow">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Campus Memories & Gallery</h1>
            <p className="text-gray-400 text-sm mt-1">Explore and share cinematic snapshots of campus life and architecture.</p>
          </div>

          <div className="flex items-center space-x-3">
            <Button primary onClick={() => setShowUploadModal(true)}>
              <ImageIcon className="w-4 h-4 mr-2" /> Upload Memory
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search memories..."
              className="w-full bg-navy-950 border border-white/10 rounded-xl px-4 py-2.5 pl-10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <select
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-navy-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
            >
              <option value="">All Categories</option>
              <option value="Architecture">Architecture</option>
              <option value="Events">Events</option>
              <option value="Nature">Nature</option>
              <option value="Academics">Academics</option>
              <option value="Sports">Sports</option>
            </select>
          </div>
        </div>

        {/* Masonry Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item, index) => {
            const isLiked = liked.has(item.id);
            return (
              <GlassCard key={item.id} delay={index * 0.05} className="group overflow-hidden p-0">
                <div className="relative h-64 overflow-hidden">
                  <img
                    src={item.image_url}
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
                  <p className="text-xs text-gray-400 mb-2">Uploaded by {item.full_name || 'Anonymous'}</p>

                  <div className="flex justify-between items-center pt-4 border-t border-white/10">
                    <button
                      onClick={() => handleLike(item.id)}
                      className={`flex items-center space-x-1.5 text-xs font-medium transition-colors ${
                        isLiked ? 'text-red-500' : 'text-gray-400 hover:text-red-400'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isLiked ? 'fill-red-500' : ''}`} />
                      <span>{item.like_count}</span>
                    </button>

                    <div className="flex items-center space-x-1.5 text-xs text-gray-400">
                      <MessageSquare className="w-4 h-4" />
                      <span>Comments {item.comment_count}</span>
                    </div>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>

        {/* Pagination */}
        {total > perPage && !loading && (
          <div className="mt-6 flex justify-center">
            <Button outline onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
              Prev
            </Button>
            <span className="mx-2 text-sm text-gray-400">
              Page {page} of {Math.ceil(total / perPage)}
            </span>
            <Button outline onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(total / perPage)}>
              Next
            </Button>
          </div>
        )}

        {/* Upload Modal */}
        {showUploadModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-navy-950 border border-white/10 p-6 rounded-3xl max-w-md w-full shadow-2xl"
            >
              <h3 className="text-xl font-bold text-white mb-4">Upload Campus Memory</h3>
              {uploading ? (
                <p className="text-gray-400 text-sm mb-4">Uploading...</p>
              ) : (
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
                    <label className="text-xs font-medium text-gray-300">Description</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe your campus memory..."
                      rows={3}
                      className="w-full bg-navy-900 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400 mt-1 resize-none"
                    /></div>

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

                  <div>
                    <label className="text-xs font-medium text-gray-300">Event (Optional)</label>
                    <select
                      value={eventId ? String(eventId) : ''}
                      onChange={(e) => setEventId(e.target.value ? Number(e.target.value) : null)}
                      className="w-full bg-navy-900 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 mt-1"
                    >
                      <option value="">Select an event</option>
                      {/* Events will be populated from API - for now show static options */}
                      <option value="1">Tech Symposium</option>
                      <option value="2">Cultural Evening</option>
                      <option value="3">Cricket Match</option>
                    </select>
                  </div>

                  <div className="flex justify-end space-x-3 pt-4">
                    <Button outline onClick={() => setShowUploadModal(false)}>Cancel</Button>
                    <Button primary type="submit" disabled={uploading}>
                      {uploading ? 'Uploading...' : 'Upload'}
                    </Button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};