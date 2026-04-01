import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Globe, 
  MessageCircle, 
  Star, 
  Users, 
  Compass, 
  Heart, 
  Shield, 
  Search,
  Check,
  ChevronLeft,
  X,
  Eye,
  EyeOff,
  Link as LinkIcon
} from 'lucide-react';

// Hardcoded data
const CATEGORIES = [
  { id: 'cultural', label: 'Cultural & Diaspora', icon: Globe, color: 'from-amber-400 to-orange-500', bgColor: 'bg-amber-500/10' },
  { id: 'language', label: 'Languages', icon: MessageCircle, color: 'from-blue-400 to-indigo-500', bgColor: 'bg-blue-500/10' },
  { id: 'faith', label: 'Faith & Spiritual', icon: Star, color: 'from-violet-400 to-purple-600', bgColor: 'bg-violet-500/10' },
  { id: 'life_stage', label: 'Life Stage', icon: Users, color: 'from-rose-400 to-pink-500', bgColor: 'bg-rose-500/10' },
  { id: 'migration', label: 'Migration', icon: Compass, color: 'from-cyan-400 to-blue-500', bgColor: 'bg-cyan-500/10' },
  { id: 'accessibility', label: 'Support Needs', icon: Heart, color: 'from-emerald-400 to-teal-500', bgColor: 'bg-emerald-500/10' },
  { id: 'identity', label: 'Identity', icon: Shield, color: 'from-fuchsia-400 to-purple-500', bgColor: 'bg-fuchsia-500/10' },
  { id: 'intent', label: 'Looking For', icon: Search, color: 'from-lime-400 to-green-500', bgColor: 'bg-lime-500/10' },
];

const COMMUNITIES = [
  // Cultural
  { id: 'c1', categoryId: 'cultural', name: 'Somali' },
  { id: 'c2', categoryId: 'cultural', name: 'Ethiopian' },
  { id: 'c3', categoryId: 'cultural', name: 'Nigerian' },
  { id: 'c4', categoryId: 'cultural', name: 'Haitian' },
  // Language
  { id: 'l1', categoryId: 'language', name: 'French-speaking' },
  { id: 'l2', categoryId: 'language', name: 'Arabic-speaking' },
  { id: 'l3', categoryId: 'language', name: 'Swahili' },
  { id: 'l4', categoryId: 'language', name: 'Spanish-speaking' },
  // Faith
  { id: 'f1', categoryId: 'faith', name: 'Muslim' },
  { id: 'f2', categoryId: 'faith', name: 'Christian' },
  { id: 'f3', categoryId: 'faith', name: 'Jewish' },
  // Life Stage
  { id: 'ls1', categoryId: 'life_stage', name: 'Newcomer' },
  { id: 'ls2', categoryId: 'life_stage', name: 'Student' },
  { id: 'ls3', categoryId: 'life_stage', name: 'Parent' },
  { id: 'ls4', categoryId: 'life_stage', name: 'Refugee' },
  // Identity
  { id: 'i1', categoryId: 'identity', name: 'LGBTQ+' },
  { id: 'i2', categoryId: 'identity', name: 'First Generation' },
  { id: 'i3', categoryId: 'identity', name: 'Second Generation' },
];

type Visibility = 'visible' | 'matching' | 'hidden';

export default function CardGrid() {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [visibilityMap, setVisibilityMap] = useState<Record<string, Visibility>>({});
  const [isCartOpen, setIsCartOpen] = useState(false);

  const toggleCommunity = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
        // Default visibility
        if (!visibilityMap[id]) {
          setVisibilityMap(vm => ({ ...vm, [id]: 'visible' }));
        }
      }
      return next;
    });
  };

  const setVisibility = (id: string, vis: Visibility) => {
    setVisibilityMap(prev => ({ ...prev, [id]: vis }));
  };

  const selectedCommunities = useMemo(() => {
    return COMMUNITIES.filter(c => selectedIds.has(c.id));
  }, [selectedIds]);

  const activeCategoryData = CATEGORIES.find(c => c.id === activeCategory);
  const activeCommunities = COMMUNITIES.filter(c => c.categoryId === activeCategory);

  return (
    <div className="flex items-center justify-center min-h-screen bg-neutral-100 p-4 font-sans">
      {/* Phone Mockup Wrapper */}
      <div className="relative w-[390px] h-[844px] bg-white rounded-[40px] shadow-2xl overflow-hidden border-[8px] border-neutral-900 ring-1 ring-neutral-200">
        
        {/* Header */}
        <header className="pt-14 pb-4 px-6 bg-white z-10 relative">
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">Your Communities</h1>
          <p className="text-neutral-500 text-sm mt-1">Select the groups that represent you.</p>
        </header>

        {/* Main Grid */}
        <div className="px-5 pb-32 h-[calc(100%-120px)] overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            {CATEGORIES.map(category => {
              const Icon = category.icon;
              const count = COMMUNITIES.filter(c => c.categoryId === category.id).length;
              const selectedCount = COMMUNITIES.filter(c => c.categoryId === category.id && selectedIds.has(c.id)).length;
              
              return (
                <button
                  key={category.id}
                  onClick={() => setActiveCategory(category.id)}
                  className={`relative flex flex-col items-start p-5 rounded-3xl text-left transition-transform active:scale-95 overflow-hidden ${
                    selectedCount > 0 ? 'ring-2 ring-[#F08C6A] ring-offset-2' : ''
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${category.color.split(' ')[1].replace('to-', '')}15, ${category.color.split(' ')[0].replace('from-', '')}30)`
                  }}
                >
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center bg-white shadow-sm mb-4 text-neutral-800`}>
                    <Icon size={24} strokeWidth={2} />
                  </div>
                  <h3 className="font-semibold text-neutral-900 leading-tight mb-1">{category.label}</h3>
                  <p className="text-xs text-neutral-600 font-medium">
                    {count} communities
                  </p>

                  {selectedCount > 0 && (
                    <div className="absolute top-4 right-4 w-6 h-6 rounded-full bg-[#F08C6A] flex items-center justify-center text-white text-xs font-bold shadow-sm">
                      {selectedCount}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Floating Cart Bar */}
        <AnimatePresence>
          {selectedIds.size > 0 && !isCartOpen && (
            <motion.div 
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="absolute bottom-6 left-5 right-5 z-40"
            >
              <button 
                onClick={() => setIsCartOpen(true)}
                className="w-full bg-[#F08C6A] text-white rounded-2xl p-4 shadow-lg flex items-center justify-between active:scale-95 transition-transform"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-bold">
                    {selectedIds.size}
                  </div>
                  <span className="font-semibold">View Selected</span>
                </div>
                <span className="text-sm font-medium bg-white/20 px-3 py-1 rounded-full">
                  Review & Privacy
                </span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Category Detail Overlay */}
        <AnimatePresence>
          {activeCategory && activeCategoryData && (
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute inset-0 bg-white z-30 flex flex-col"
            >
              <div className={`pt-14 pb-6 px-6 text-white bg-gradient-to-br ${activeCategoryData.color}`}>
                <button 
                  onClick={() => setActiveCategory(null)}
                  className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center mb-6 active:bg-white/30"
                >
                  <ChevronLeft size={24} />
                </button>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center text-neutral-800 shadow-md">
                    <activeCategoryData.icon size={28} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">{activeCategoryData.label}</h2>
                    <p className="text-white/80 font-medium">{activeCommunities.length} communities</p>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 bg-neutral-50">
                {activeCommunities.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    {activeCommunities.map(community => {
                      const isSelected = selectedIds.has(community.id);
                      return (
                        <button
                          key={community.id}
                          onClick={() => toggleCommunity(community.id)}
                          className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${
                            isSelected 
                              ? `border-[${activeCategoryData.color.split(' ')[0]}] bg-white shadow-sm` 
                              : 'border-transparent bg-white shadow-sm'
                          }`}
                        >
                          <span className={`font-medium ${isSelected ? 'text-neutral-900' : 'text-neutral-700'}`}>
                            {community.name}
                          </span>
                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                            isSelected 
                              ? 'border-[#F08C6A] bg-[#F08C6A] text-white' 
                              : 'border-neutral-300'
                          }`}>
                            {isSelected && <Check size={14} strokeWidth={3} />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-10 text-neutral-500">
                    <p>No communities found in this category.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Selected / Cart Drawer Overlay */}
        <AnimatePresence>
          {isCartOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/60 z-40"
                onClick={() => setIsCartOpen(false)}
              />
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="absolute bottom-0 left-0 right-0 h-[85%] bg-white rounded-t-[40px] z-50 flex flex-col shadow-2xl"
              >
                <div className="flex items-center justify-between p-6 border-b border-neutral-100">
                  <div>
                    <h2 className="text-xl font-bold text-neutral-900">Selected</h2>
                    <p className="text-sm text-neutral-500">{selectedIds.size} communities</p>
                  </div>
                  <button 
                    onClick={() => setIsCartOpen(false)}
                    className="w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-600 active:bg-neutral-200"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                  {selectedCommunities.length > 0 ? (
                    <div className="flex flex-col gap-6">
                      {selectedCommunities.map(community => {
                        const category = CATEGORIES.find(c => c.id === community.categoryId);
                        const Icon = category?.icon || Globe;
                        const vis = visibilityMap[community.id] || 'visible';
                        
                        return (
                          <div key={community.id} className="flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${category?.bgColor || 'bg-neutral-100'} text-neutral-700`}>
                                  <Icon size={18} />
                                </div>
                                <div>
                                  <h4 className="font-semibold text-neutral-900">{community.name}</h4>
                                  <p className="text-xs text-neutral-500">{category?.label}</p>
                                </div>
                              </div>
                              <button 
                                onClick={() => toggleCommunity(community.id)}
                                className="text-neutral-400 p-2"
                              >
                                <X size={18} />
                              </button>
                            </div>
                            
                            {/* Privacy Controls for this item */}
                            <div className="bg-neutral-50 rounded-xl p-2 flex items-center gap-1">
                              {[
                                { id: 'visible', label: 'Visible', icon: Eye },
                                { id: 'matching', label: 'Match Only', icon: LinkIcon },
                                { id: 'hidden', label: 'Hidden', icon: EyeOff }
                              ].map(opt => (
                                <button
                                  key={opt.id}
                                  onClick={() => setVisibility(community.id, opt.id as Visibility)}
                                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-medium transition-colors ${
                                    vis === opt.id 
                                      ? 'bg-white shadow-sm text-neutral-900 ring-1 ring-neutral-200' 
                                      : 'text-neutral-500 hover:bg-neutral-100'
                                  }`}
                                >
                                  <opt.icon size={14} />
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-10 text-neutral-500">
                      <p>No communities selected.</p>
                    </div>
                  )}
                </div>
                
                {selectedCommunities.length > 0 && (
                  <div className="p-6 border-t border-neutral-100 pb-10">
                    <button className="w-full bg-[#F08C6A] text-white font-semibold rounded-2xl py-4 active:scale-95 transition-transform">
                      Confirm & Continue
                    </button>
                  </div>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
