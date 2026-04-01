import React, { useState, useMemo } from 'react';
import {
  Search,
  Eye,
  EyeOff,
  Link as LinkIcon,
  X,
  Globe,
  MessageCircle,
  Star,
  Users,
  Compass,
  Heart,
  Shield,
  Search as SearchIcon,
  Check,
  ChevronLeft,
  Smartphone,
  Battery,
  Wifi,
  Signal
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';

type CommunityVisibility = 'visible' | 'matching' | 'hidden';

const COMMUNITY_GROUPS = [
  { type: 'cultural', label: 'Cultural', icon: Globe },
  { type: 'language', label: 'Language', icon: MessageCircle },
  { type: 'faith', label: 'Faith', icon: Star },
  { type: 'life_stage', label: 'Life Stage', icon: Users },
  { type: 'migration', label: 'Migration', icon: Compass },
  { type: 'accessibility', label: 'Accessibility', icon: Heart },
  { type: 'identity', label: 'Identity', icon: Shield },
  { type: 'intent', label: 'Intent', icon: SearchIcon },
];

const COMMUNITIES = [
  { id: '1', name: 'Somali', type: 'cultural' },
  { id: '2', name: 'Ethiopian', type: 'cultural' },
  { id: '3', name: 'Nigerian', type: 'cultural' },
  { id: '4', name: 'Haitian', type: 'cultural' },
  { id: '5', name: 'Jamaican', type: 'cultural' },
  { id: '6', name: 'French-speaking', type: 'language' },
  { id: '7', name: 'Arabic-speaking', type: 'language' },
  { id: '8', name: 'Swahili', type: 'language' },
  { id: '9', name: 'Spanish-speaking', type: 'language' },
  { id: '10', name: 'Muslim', type: 'faith' },
  { id: '11', name: 'Christian', type: 'faith' },
  { id: '12', name: 'Jewish', type: 'faith' },
  { id: '13', name: 'Newcomer', type: 'life_stage' },
  { id: '14', name: 'Student', type: 'life_stage' },
  { id: '15', name: 'Parent', type: 'life_stage' },
  { id: '16', name: 'Refugee', type: 'migration' },
  { id: '17', name: 'First Generation', type: 'migration' },
  { id: '18', name: 'Neurodivergent', type: 'accessibility' },
  { id: '19', name: 'LGBTQ+', type: 'identity' },
  { id: '20', name: 'Mentorship', type: 'intent' },
  { id: '21', name: 'Professional Services', type: 'intent' },
];

const BRAND_CORAL = '#F08C6A';

export default function TabBrowse() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState(COMMUNITY_GROUPS[0].type);
  const [selectedIds, setSelectedIds] = useState<string[]>(['1', '6', '13']);
  const [visibilityMap, setVisibilityMap] = useState<Record<string, CommunityVisibility>>({
    '1': 'visible',
    '6': 'matching',
    '13': 'hidden',
  });

  const toggleCommunity = (id: string) => {
    setSelectedIds(prev => {
      if (prev.includes(id)) {
        const next = prev.filter(x => x !== id);
        const { [id]: _, ...restVis } = visibilityMap;
        setVisibilityMap(restVis);
        return next;
      }
      setVisibilityMap(prevVis => ({ ...prevVis, [id]: 'visible' }));
      return [...prev, id];
    });
  };

  const cycleVisibility = (id: string) => {
    setVisibilityMap(prev => {
      const current = prev[id] || 'visible';
      const next = current === 'visible' ? 'matching' : current === 'matching' ? 'hidden' : 'visible';
      return { ...prev, [id]: next };
    });
  };

  const filteredCommunities = useMemo(() => {
    let filtered = COMMUNITIES;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = COMMUNITIES.filter(c => c.name.toLowerCase().includes(q));
    } else {
      filtered = COMMUNITIES.filter(c => c.type === activeTab);
    }
    return filtered;
  }, [searchQuery, activeTab]);

  const getVisibilityIcon = (visibility: CommunityVisibility) => {
    switch (visibility) {
      case 'visible': return <Eye size={14} />;
      case 'matching': return <LinkIcon size={14} />;
      case 'hidden': return <EyeOff size={14} />;
    }
  };

  const getVisibilityLabel = (visibility: CommunityVisibility) => {
    switch (visibility) {
      case 'visible': return 'Public';
      case 'matching': return 'Matching';
      case 'hidden': return 'Private';
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-neutral-100 p-4 font-sans">
      {/* Phone Mockup Frame */}
      <div className="relative w-[390px] h-[844px] bg-white rounded-[40px] shadow-xl overflow-hidden border-[8px] border-neutral-800 flex flex-col">
        
        {/* Status Bar */}
        <div className="flex justify-between items-center px-6 pt-3 pb-2 text-neutral-900 bg-white z-10">
          <span className="text-[14px] font-semibold tracking-tighter">9:41</span>
          <div className="flex gap-1.5 items-center">
            <Signal size={16} className="fill-current" />
            <Wifi size={16} />
            <Battery size={20} className="fill-current" />
          </div>
        </div>

        {/* Header */}
        <div className="px-5 pt-2 pb-4 bg-white z-10">
          <div className="flex items-center gap-3 mb-4">
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-neutral-100 text-neutral-700 hover:bg-neutral-200 transition-colors">
              <ChevronLeft size={20} />
            </button>
            <h1 className="text-xl font-bold text-neutral-900">Your Identity</h1>
          </div>
          
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
            <Input 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search cultures, languages, faiths..." 
              className="pl-10 h-12 bg-neutral-100/80 border-transparent rounded-2xl focus-visible:ring-[#F08C6A] text-[15px]"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pb-8 bg-white flex flex-col">
          {/* Selected Communities Strip */}
          {selectedIds.length > 0 && (
            <div className="mb-6 pt-2">
              <div className="px-5 mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-neutral-800">Your Communities</h2>
                <span className="text-xs font-medium text-neutral-500 bg-neutral-100 px-2 py-0.5 rounded-full">{selectedIds.length}</span>
              </div>
              <div className="flex overflow-x-auto px-5 pb-2 gap-2 hide-scrollbar scroll-smooth">
                {selectedIds.map(id => {
                  const comm = COMMUNITIES.find(c => c.id === id);
                  if (!comm) return null;
                  const vis = visibilityMap[id];
                  
                  return (
                    <div key={id} className="flex-none flex items-center bg-[#F08C6A]/10 border border-[#F08C6A]/20 rounded-full pl-3 pr-1 py-1.5 animate-in slide-in-from-right-4 fade-in duration-300">
                      <span className="text-sm font-medium text-[#D1694A] mr-2 whitespace-nowrap">{comm.name}</span>
                      
                      <button 
                        onClick={() => cycleVisibility(id)}
                        className="w-7 h-7 flex items-center justify-center rounded-full text-[#D1694A] hover:bg-[#F08C6A]/20 transition-colors mr-1"
                        title={getVisibilityLabel(vis)}
                      >
                        {getVisibilityIcon(vis)}
                      </button>
                      
                      <button 
                        onClick={() => toggleCommunity(id)}
                        className="w-7 h-7 flex items-center justify-center rounded-full text-[#D1694A] hover:bg-[#F08C6A]/20 hover:text-red-500 transition-colors"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Instagram-style Category Tabs */}
          {!searchQuery && (
            <div className="mb-6">
              <div className="flex overflow-x-auto px-5 gap-4 hide-scrollbar py-1">
                {COMMUNITY_GROUPS.map(group => {
                  const isActive = activeTab === group.type;
                  const GroupIcon = group.icon;
                  const count = COMMUNITIES.filter(c => c.type === group.type && selectedIds.includes(c.id)).length;
                  
                  return (
                    <button
                      key={group.type}
                      onClick={() => setActiveTab(group.type)}
                      className="flex flex-col items-center gap-2 group flex-none"
                    >
                      <div className={cn(
                        "w-16 h-16 rounded-full flex items-center justify-center relative transition-all duration-300",
                        isActive 
                          ? "bg-gradient-to-tr from-[#F08C6A] to-[#f4a78c] shadow-md transform scale-105" 
                          : "bg-neutral-50 border border-neutral-200 group-hover:bg-neutral-100"
                      )}>
                        <GroupIcon 
                          size={24} 
                          className={cn(
                            "transition-colors",
                            isActive ? "text-white" : "text-neutral-500"
                          )} 
                        />
                        {count > 0 && !isActive && (
                          <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#F08C6A] text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">
                            {count}
                          </div>
                        )}
                      </div>
                      <span className={cn(
                        "text-[11px] text-center w-20 leading-tight transition-colors",
                        isActive ? "font-bold text-[#F08C6A]" : "font-medium text-neutral-500"
                      )}>
                        {group.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Communities Grid/List */}
          <div className="px-5 flex-1">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-neutral-900">
                {searchQuery ? 'Search Results' : COMMUNITY_GROUPS.find(g => g.type === activeTab)?.label}
              </h2>
            </div>
            
            {filteredCommunities.length === 0 ? (
              <div className="text-center py-12 px-4">
                <div className="w-16 h-16 mx-auto bg-neutral-100 rounded-full flex items-center justify-center mb-4">
                  <SearchIcon size={24} className="text-neutral-400" />
                </div>
                <h3 className="text-neutral-900 font-semibold mb-1">No communities found</h3>
                <p className="text-neutral-500 text-sm">Try searching for something else or browse categories.</p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                {filteredCommunities.map(comm => {
                  const isSelected = selectedIds.includes(comm.id);
                  return (
                    <button
                      key={comm.id}
                      onClick={() => toggleCommunity(comm.id)}
                      className={cn(
                        "flex items-center gap-2 px-4 py-3 rounded-2xl border transition-all duration-200 text-left",
                        isSelected 
                          ? "bg-[#F08C6A] border-[#F08C6A] text-white shadow-sm" 
                          : "bg-white border-neutral-200 text-neutral-700 hover:border-[#F08C6A]/50 hover:bg-neutral-50"
                      )}
                    >
                      <span className={cn("text-[15px]", isSelected ? "font-semibold" : "font-medium")}>
                        {comm.name}
                      </span>
                      {isSelected && (
                        <Check size={16} className="text-white ml-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        
        {/* Bottom Bar Indicator */}
        <div className="h-[34px] w-full bg-white flex items-center justify-center pb-2 z-10 absolute bottom-0">
          <div className="w-[134px] h-[5px] bg-neutral-900 rounded-full"></div>
        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}} />
    </div>
  );
}
