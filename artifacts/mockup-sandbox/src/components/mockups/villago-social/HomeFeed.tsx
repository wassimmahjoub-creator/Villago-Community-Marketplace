import { Bell, Search, Home, Compass, Users, Inbox, User, Plus, ChevronRight, Heart, MessageCircle, Share2, Calendar, MapPin, Star, CheckCircle, Briefcase, HelpCircle, ThumbsUp } from "lucide-react";

const BLUE = "#1877F2";
const BG = "#F0F2F5";

const stories = [
  { name: "Your Story", bg: BLUE, initial: "+", ring: false },
  { name: "Amira B.", bg: "#E91E8C", initial: "A", ring: true },
  { name: "Khalid M.", bg: "#059669", initial: "K", ring: true },
  { name: "Sara N.", bg: "#7C3AED", initial: "S", ring: true },
  { name: "Omar T.", bg: "#D97706", initial: "O", ring: true },
];

export function HomeFeed() {
  return (
    <div className="flex flex-col h-screen bg-[#F0F2F5] font-['Inter'] overflow-hidden max-w-[420px] mx-auto" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* ── HEADER ── */}
      <div className="bg-white px-4 pt-10 pb-2 flex items-center gap-2 shadow-sm z-10">
        <span className="text-[22px] font-black text-[#FF6B35] tracking-tight flex-shrink-0">VillaGo</span>
        <div className="flex-1 bg-[#F0F2F5] rounded-full flex items-center gap-2 px-3 py-2">
          <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <span className="text-[13px] text-gray-400">Search communities, vendors…</span>
        </div>
        <div className="relative flex-shrink-0">
          <div className="w-9 h-9 rounded-full bg-[#F0F2F5] flex items-center justify-center">
            <Bell className="w-5 h-5 text-gray-600" />
          </div>
          <div className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-500 flex items-center justify-center border-2 border-white">
            <span className="text-white text-[8px] font-bold">3</span>
          </div>
        </div>
        <div className="w-9 h-9 rounded-full bg-[#1877F2] flex items-center justify-center flex-shrink-0">
          <span className="text-white text-sm font-bold">A</span>
        </div>
      </div>

      {/* ── SCROLLABLE FEED ── */}
      <div className="flex-1 overflow-y-auto">
        {/* Stories */}
        <div className="bg-white px-4 py-3 mt-2 shadow-sm">
          <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
            {stories.map((s, i) => (
              <div key={i} className="flex flex-col items-center gap-1 flex-shrink-0">
                <div className={`relative w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-xl ${s.ring ? "p-[2px]" : ""}`}
                  style={{ background: s.ring ? `linear-gradient(135deg, ${s.bg}, ${s.bg}88)` : "transparent" }}>
                  {s.ring && <div className="w-full h-full rounded-full flex items-center justify-center text-white font-bold" style={{ background: s.bg }}>{s.initial}</div>}
                  {!s.ring && (
                    <div className="w-14 h-14 rounded-full border-2 border-dashed border-[#1877F2] flex items-center justify-center bg-[#E8F0FE]">
                      <Plus className="w-6 h-6 text-[#1877F2]" />
                    </div>
                  )}
                </div>
                <span className="text-[10px] text-gray-600 font-medium w-14 text-center truncate">{s.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Post Composer */}
        <div className="bg-white mt-2 px-4 py-3 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-[#1877F2] flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold">A</span>
            </div>
            <div className="flex-1 bg-[#F0F2F5] rounded-full px-4 py-2.5 cursor-pointer">
              <span className="text-[14px] text-gray-500">Share with your community…</span>
            </div>
          </div>
          <div className="flex border-t border-gray-100 pt-2 gap-1">
            <button className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg hover:bg-gray-50">
              <Calendar className="w-4 h-4 text-[#1877F2]" />
              <span className="text-[12px] font-semibold text-gray-600">Event</span>
            </button>
            <button className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg hover:bg-gray-50">
              <Briefcase className="w-4 h-4 text-amber-500" />
              <span className="text-[12px] font-semibold text-gray-600">Service</span>
            </button>
            <button className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg hover:bg-gray-50">
              <HelpCircle className="w-4 h-4 text-pink-500" />
              <span className="text-[12px] font-semibold text-gray-600">Question</span>
            </button>
          </div>
        </div>

        {/* Event Card */}
        <div className="bg-white mt-2 shadow-sm">
          <div className="flex items-center gap-2 px-4 py-2.5">
            <div className="w-8 h-8 rounded-full bg-[#1877F2] flex items-center justify-center">
              <Calendar className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-[12px] font-semibold text-gray-800">Moroccan Diaspora Toronto</div>
              <div className="text-[11px] text-gray-500">Upcoming Community Event · 4h ago</div>
            </div>
          </div>

          <div className="relative mx-4 mb-3 rounded-2xl overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1489392191049-fc10c97e64b9?w=500&q=80"
              alt="Event"
              className="w-full h-44 object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <div className="absolute top-3 left-3 bg-white rounded-xl px-2.5 py-1 flex items-center gap-1">
              <span className="text-[10px] font-black text-[#1877F2] uppercase">MAY</span>
              <span className="text-[18px] font-black text-[#1877F2] leading-none">3</span>
            </div>
            <div className="absolute top-3 right-3 bg-green-500 rounded-full px-3 py-1">
              <span className="text-white text-[10px] font-bold">FREE</span>
            </div>
            <div className="absolute bottom-3 left-3 right-3">
              <div className="text-white font-bold text-[16px] leading-snug">Afro-Caribbean Hair & Beauty Expo</div>
              <div className="flex items-center gap-1 mt-1">
                <MapPin className="w-3 h-3 text-white/80" />
                <span className="text-white/80 text-[11px]">Convention Centre, Toronto</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 px-4 pb-2">
            <div className="flex -space-x-2">
              {["#E91E8C","#7C3AED","#059669"].map((c,i) => (
                <div key={i} className="w-5 h-5 rounded-full border-2 border-white" style={{ background: c }} />
              ))}
            </div>
            <span className="text-[12px] text-gray-600 flex-1">47 people going · 23 spots left</span>
            <button className="bg-[#1877F2] text-white text-[12px] font-bold px-4 py-1.5 rounded-full">Get Tickets</button>
          </div>

          <div className="border-t border-gray-100 flex px-4 py-1.5 gap-1">
            {[
              { icon: ThumbsUp, label: "Interested", color: "text-gray-500" },
              { icon: MessageCircle, label: "Comment", color: "text-gray-500" },
              { icon: Share2, label: "Share", color: "text-gray-500" },
            ].map(({ icon: Icon, label, color }) => (
              <button key={label} className="flex-1 flex items-center justify-center gap-1.5 py-1 rounded-lg hover:bg-gray-50">
                <Icon className={`w-4 h-4 ${color}`} />
                <span className={`text-[12px] font-semibold ${color}`}>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Vendor Announcement Card */}
        <div className="bg-white mt-2 shadow-sm">
          <div className="flex items-center gap-2 px-4 py-2.5">
            <div className="w-9 h-9 rounded-full bg-amber-500 flex items-center justify-center">
              <span className="text-white font-bold text-sm">G</span>
            </div>
            <div className="flex-1">
              <div className="text-[12px] font-semibold text-gray-800">globalys Catering</div>
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-gray-500">Sponsored ·</span>
                <span className="text-[10px] bg-green-100 text-green-700 font-semibold px-1.5 py-0.5 rounded-full">Special Offer</span>
              </div>
            </div>
            <span className="text-[11px] text-[#1877F2] font-semibold">Follow</span>
          </div>

          <div className="px-4 pb-3">
            <div className="text-[15px] font-bold text-gray-900 mb-1">🎉 20% Off Your First Catering Order!</div>
            <div className="text-[13px] text-gray-600 leading-relaxed">Use code <span className="font-bold text-[#1877F2]">WELCOME20</span> for 20% off your first catering order. Authentic Moroccan cuisine for your next event — tagines, couscous, pastilla & more.</div>
          </div>

          <img src="https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=500&q=80" alt="Food" className="w-full h-32 object-cover" />

          <div className="px-4 py-2 flex items-center justify-between">
            <div className="flex items-center gap-1">
              <div className="w-5 h-5 rounded-full bg-[#1877F2] flex items-center justify-center">
                <ThumbsUp className="w-3 h-3 text-white" />
              </div>
              <span className="text-[12px] text-gray-500">34 reactions · 8 comments</span>
            </div>
            <button className="text-[12px] text-[#1877F2] font-semibold">View Business →</button>
          </div>

          <div className="border-t border-gray-100 flex px-4 py-1.5 gap-1">
            {[
              { icon: ThumbsUp, label: "Like", color: "text-gray-500" },
              { icon: MessageCircle, label: "Comment", color: "text-gray-500" },
              { icon: Share2, label: "Share", color: "text-gray-500" },
            ].map(({ icon: Icon, label }) => (
              <button key={label} className="flex-1 flex items-center justify-center gap-1.5 py-1 rounded-lg hover:bg-gray-50">
                <Icon className="w-4 h-4 text-gray-500" />
                <span className="text-[12px] font-semibold text-gray-500">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Community Q&A Card */}
        <div className="bg-white mt-2 px-4 py-3 shadow-sm mb-24">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-9 h-9 rounded-full bg-violet-500 flex items-center justify-center">
              <span className="text-white font-bold text-sm">T</span>
            </div>
            <div className="flex-1">
              <div className="text-[12px] font-semibold text-gray-800">Test User</div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] bg-[#EBF5FB] text-[#1877F2] font-semibold px-2 py-0.5 rounded-full">Immigration</span>
                <span className="text-[10px] text-gray-500">4w ago</span>
              </div>
            </div>
            <CheckCircle className="w-4 h-4 text-[#1877F2]" />
          </div>
          <div className="mb-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-100 text-violet-700 mb-2">
              <span className="w-2 h-2 rounded-full bg-violet-500 inline-block" />
              Immigration
            </span>
            <div className="text-[14px] font-bold text-gray-900">Best immigration lawyer in Montreal?</div>
            <div className="text-[12px] text-gray-500 mt-0.5">Looking for a lawyer who speaks Arabic and French…</div>
          </div>
          <div className="flex items-center gap-3 mt-2 pt-2 border-t border-gray-100">
            <button className="flex items-center gap-1">
              <div className="w-6 h-6 rounded-full bg-[#E8F0FE] flex items-center justify-center">
                <ThumbsUp className="w-3 h-3 text-[#1877F2]" />
              </div>
              <span className="text-[12px] text-[#1877F2] font-semibold">1</span>
            </button>
            <div className="flex items-center gap-1">
              <MessageCircle className="w-4 h-4 text-gray-400" />
              <span className="text-[12px] text-gray-500">2 replies</span>
            </div>
            <div className="flex-1" />
            <button className="bg-[#E8F0FE] text-[#1877F2] text-[12px] font-bold px-4 py-1.5 rounded-full">Answer</button>
          </div>
        </div>
      </div>

      {/* ── BOTTOM TAB BAR ── */}
      <div className="bg-white border-t border-gray-200 px-2 pb-6 pt-1 flex items-center justify-around absolute bottom-0 left-0 right-0">
        {[
          { icon: Home, label: "Home", active: true },
          { icon: Compass, label: "Explore", active: false },
          { icon: Users, label: "Community", active: false },
          { icon: Inbox, label: "Inbox", active: false, badge: 3 },
          { icon: User, label: "Profile", active: false },
        ].map(({ icon: Icon, label, active, badge }) => (
          <div key={label} className="flex flex-col items-center gap-0.5 relative">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${active ? "bg-[#E8F0FE]" : ""}`}>
              <Icon className={`w-5 h-5 ${active ? "text-[#1877F2]" : "text-gray-500"}`} />
              {badge && (
                <div className="absolute -top-0.5 right-0 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center border-2 border-white">
                  <span className="text-white text-[8px] font-bold">{badge}</span>
                </div>
              )}
            </div>
            <span className={`text-[9px] font-semibold ${active ? "text-[#1877F2]" : "text-gray-500"}`}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
