import React, { useState, useMemo } from 'react';
import { 
  Search, Globe, MessageCircle, Star, Users, Compass, 
  Heart, Shield, Eye, EyeOff, Link as LinkIcon, 
  Plus, X, ChevronRight, Check, Target
} from 'lucide-react';
import { cn } from '@/lib/utils';

// --- Types & Data ---

type CommunityType = 'cultural' | 'language' | 'faith' | 'life_stage' | 'migration' | 'accessibility' | 'identity' | 'intent';

interface Community {
  id: string;
  name: string;
  type: CommunityType;
  icon: React.ElementType;
}

const TYPE_CONFIG: Record<CommunityType, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  cultural: { label: 'Cultural', color: 'text-amber-600', bg: 'bg-amber-100', icon: Globe },
  language: { label: 'Language', color: 'text-blue-600', bg: 'bg-blue-100', icon: MessageCircle },
  faith: { label: 'Faith', color: 'text-purple-600', bg: 'bg-purple-100', icon: Star },
  life_stage: { label: 'Life Stage', color: 'text-orange-600', bg: 'bg-orange-100', icon: Users },
  migration: { label: 'Migration', color: 'text-sky-600', bg: 'bg-sky-100', icon: Compass },
  accessibility: { label: 'Accessibility', color: 'text-pink-600', bg: 'bg-pink-100', icon: Heart },
  identity: { label: 'Identity', color: 'text-violet-600', bg: 'bg-violet-100', icon: Shield },
  intent: { label: 'Intent', color: 'text-green-600', bg: 'bg-green-100', icon: Target },
};

const SAMPLE_COMMUNITIES: Community[] = [
  { id: '1', name: 'Somali', type: 'cultural', icon: Globe },
  { id: '2', name: 'Ethiopian', type: 'cultural', icon: Globe },
  { id: '3', name: 'Nigerian', type: 'cultural', icon: Globe },
  { id: '4', name: 'Haitian', type: 'cultural', icon: Globe },
  { id: '5', name: 'French-speaking', type: 'language', icon: MessageCircle },
  { id: '6', name: 'Arabic-speaking', type: 'language', icon: MessageCircle },
  { id: '7', name: 'Swahili', type: 'language', icon: MessageCircle },
  { id: '8', name: 'Spanish-speaking', type: 'language', icon: MessageCircle },
  { id: '9', name: 'LGBTQ+', type: 'identity', icon: Shield },
  { id: '10', name: 'Muslim', type: 'faith', icon: Star },
  { id: '11', name: 'Christian', type: 'faith', icon: Star },
  { id: '12', name: 'Newcomer', type: 'life_stage', icon: Users },
  { id: '13', name: 'Student', type: 'life_stage', icon: Users },
  { id: '14', name: 'Parent', type: 'life_stage', icon: Users },
  { id: '15', name: 'Refugee', type: 'migration', icon: Compass },
  { id: '16', name: 'Looking for housing', type: 'intent', icon: Target },
  { id: '17', name: 'Looking for work', type: 'intent', icon: Target },
  { id: '18', name: 'Deaf / Hard of Hearing', type: 'accessibility', icon: Heart },
];

const POPULAR_IDS = ['1', '5', '10', '12', '14', '9', '6', '16'];

type PrivacyLevel = 'visible' | 'matching' | 'hidden';

const PRIVACY_OPTIONS: { value: PrivacyLevel; label: string; icon: React.ElementType }[] = [
  { value: 'visible', label: 'Visible on profile', icon: Eye },
  { value: 'matching', label: 'Matching only', icon: LinkIcon },
  { value: 'hidden', label: 'Hidden completely', icon: EyeOff },
];

// --- Components ---

export default function SearchFirstMockup() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>(['12']); // Pre-select Newcomer
  const [privacyMap, setPrivacyMap] = useState<Record<string, PrivacyLevel>>({
    '12': 'visible'
  });
  const [activePrivacyMenu, setActivePrivacyMenu] = useState<string | null>(null);

  const toggleSelection = (id: string) => {
    setSelectedIds(prev => {
      if (prev.includes(id)) {
        const next = prev.filter(x => x !== id);
        const newMap = { ...privacyMap };
        delete newMap[id];
        setPrivacyMap(newMap);
        return next;
      }
      setPrivacyMap(prevMap => ({ ...prevMap, [id]: 'visible' }));
      return [...prev, id];
    });
  };

  const setPrivacy = (id: string, level: PrivacyLevel) => {
    setPrivacyMap(prev => ({ ...prev, [id]: level }));
    setActivePrivacyMenu(null);
  };

  const isSearching = searchQuery.trim().length > 0;

  const searchResults = useMemo(() => {
    if (!isSearching) return [];
    const q = searchQuery.toLowerCase();
    return SAMPLE_COMMUNITIES.filter(c => c.name.toLowerCase().includes(q));
  }, [searchQuery, isSearching]);

  // Group results by type for display
  const groupedResults = useMemo(() => {
    const groups: Record<string, Community[]> = {};
    searchResults.forEach(c => {
      if (!groups[c.type]) groups[c.type] = [];
      groups[c.type].push(c);
    });
    return groups;
  }, [searchResults]);

  const popularCommunities = useMemo(() => {
    return SAMPLE_COMMUNITIES.filter(c => POPULAR_IDS.includes(c.id) && !selectedIds.includes(c.id));
  }, [selectedIds]);

  const selectedCommunities = useMemo(() => {
    return SAMPLE_COMMUNITIES.filter(c => selectedIds.includes(c.id));
  }, [selectedIds]);

  return (
    <div className="min-h-screen bg-neutral-900 flex items-center justify-center p-4 font-sans">
      {/* Phone Frame */}
      <div className="w-[390px] h-[844px] bg-[#FAFAFA] rounded-[3rem] shadow-2xl overflow-hidden relative ring-8 ring-neutral-800 flex flex-col">
        
        {/* Header */}
        <div className="pt-14 pb-4 px-6 bg-white z-10 sticky top-0">
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">Your Identity</h1>
          <p className="text-neutral-500 text-sm mt-1">Add communities to personalize your experience.</p>
          
          {/* Search Hero */}
          <div className="mt-6 relative">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-neutral-400" />
            </div>
            <input
              type="text"
              className="w-full bg-neutral-100 border-none rounded-2xl py-4 pl-12 pr-10 text-base font-medium placeholder:text-neutral-400 focus:ring-2 focus:ring-[#F08C6A]/30 transition-all"
              placeholder="Search communities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {isSearching && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-4 flex items-center"
              >
                <X className="h-5 w-5 text-neutral-400 hover:text-neutral-600" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 pb-24 space-y-8 bg-[#FAFAFA]">
          
          {/* Selected Identity Stack */}
          {selectedCommunities.length > 0 && !isSearching && (
            <div className="pt-2 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-3">Your Playlist</h2>
              <div className="flex flex-col gap-2">
                {selectedCommunities.map((community) => {
                  const conf = TYPE_CONFIG[community.type];
                  const privacy = privacyMap[community.id] || 'visible';
                  const PrivacyIcon = PRIVACY_OPTIONS.find(p => p.value === privacy)?.icon || Eye;
                  const isMenuOpen = activePrivacyMenu === community.id;

                  return (
                    <div key={community.id} className="relative">
                      <div className="bg-white rounded-xl p-3 shadow-sm border border-neutral-100 flex items-center justify-between group transition-all">
                        <div className="flex items-center gap-3">
                          <div className={cn("w-10 h-10 rounded-full flex items-center justify-center", conf.bg, conf.color)}>
                            <conf.icon className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-semibold text-neutral-900">{community.name}</div>
                            <div className="text-xs text-neutral-500 flex items-center gap-1">
                              {conf.label}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => setActivePrivacyMenu(isMenuOpen ? null : community.id)}
                            className={cn(
                              "p-2 rounded-full transition-colors",
                              isMenuOpen ? "bg-neutral-100 text-neutral-900" : "text-neutral-400 hover:bg-neutral-50"
                            )}
                          >
                            <PrivacyIcon className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => toggleSelection(community.id)}
                            className="p-2 text-neutral-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Privacy Menu Dropdown */}
                      {isMenuOpen && (
                        <div className="absolute right-12 top-12 w-48 bg-white rounded-xl shadow-xl border border-neutral-100 p-1 z-20 animate-in zoom-in-95 duration-200">
                          {PRIVACY_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              onClick={() => setPrivacy(community.id, opt.value)}
                              className={cn(
                                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left",
                                privacy === opt.value 
                                  ? "bg-[#F08C6A]/10 text-[#F08C6A]" 
                                  : "text-neutral-600 hover:bg-neutral-50"
                              )}
                            >
                              <opt.icon className="w-4 h-4" />
                              {opt.label}
                              {privacy === opt.value && <Check className="w-4 h-4 ml-auto" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Default State: Popular/Trending */}
          {!isSearching && popularCommunities.length > 0 && (
            <div className="animate-in fade-in duration-500 delay-150 fill-mode-both">
              <h2 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-4">Trending</h2>
              <div className="grid grid-cols-2 gap-3">
                {popularCommunities.slice(0, 6).map((community) => {
                  const conf = TYPE_CONFIG[community.type];
                  return (
                    <button
                      key={community.id}
                      onClick={() => toggleSelection(community.id)}
                      className="bg-white p-4 rounded-2xl border border-neutral-100 shadow-sm hover:shadow-md hover:border-[#F08C6A]/30 transition-all text-left flex flex-col gap-3 group"
                    >
                      <div className={cn("w-8 h-8 rounded-full flex items-center justify-center", conf.bg, conf.color)}>
                        <conf.icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-neutral-900 text-sm leading-tight group-hover:text-[#F08C6A] transition-colors">{community.name}</div>
                        <div className="text-xs text-neutral-400 mt-0.5">{conf.label}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
              
              <button className="w-full mt-6 py-4 flex items-center justify-between bg-white rounded-2xl px-5 shadow-sm border border-neutral-100 text-neutral-600 hover:text-neutral-900 transition-colors">
                <span className="font-medium">Browse all 228 communities</span>
                <ChevronRight className="w-5 h-5 text-neutral-400" />
              </button>
            </div>
          )}

          {/* Search State: Live Results */}
          {isSearching && (
            <div className="animate-in fade-in duration-200">
              {searchResults.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Search className="w-6 h-6 text-neutral-400" />
                  </div>
                  <h3 className="text-neutral-900 font-semibold">No results found</h3>
                  <p className="text-neutral-500 text-sm mt-1">Try a different keyword or category.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {Object.entries(groupedResults).map(([type, items]) => {
                    const conf = TYPE_CONFIG[type as CommunityType];
                    return (
                      <div key={type}>
                        <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                          <conf.icon className="w-3 h-3" />
                          {conf.label}
                        </h3>
                        <div className="bg-white rounded-2xl shadow-sm border border-neutral-100 overflow-hidden divide-y divide-neutral-50">
                          {items.map(community => {
                            const isSelected = selectedIds.includes(community.id);
                            return (
                              <button
                                key={community.id}
                                onClick={() => toggleSelection(community.id)}
                                className={cn(
                                  "w-full flex items-center justify-between p-4 transition-colors",
                                  isSelected ? "bg-[#F08C6A]/5" : "hover:bg-neutral-50"
                                )}
                              >
                                <span className={cn(
                                  "font-medium",
                                  isSelected ? "text-[#F08C6A]" : "text-neutral-900"
                                )}>
                                  {community.name}
                                </span>
                                <div className={cn(
                                  "w-6 h-6 rounded-full flex items-center justify-center border",
                                  isSelected 
                                    ? "bg-[#F08C6A] border-[#F08C6A] text-white" 
                                    : "border-neutral-200 text-transparent"
                                )}>
                                  <Check className="w-3.5 h-3.5" />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Bottom Action Bar */}
        <div className="absolute bottom-0 inset-x-0 p-6 bg-gradient-to-t from-[#FAFAFA] via-[#FAFAFA] to-transparent pt-12">
          <button className="w-full bg-neutral-900 text-white rounded-2xl py-4 font-semibold text-base hover:bg-neutral-800 transition-colors shadow-lg shadow-neutral-900/20 active:scale-[0.98]">
            Continue
          </button>
        </div>

      </div>
    </div>
  );
}
