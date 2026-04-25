import { Edit3, MessageSquare, MoreHorizontal, CheckCircle, MapPin, ChevronRight, Heart, Calendar, Gift, Settings, LogOut, Home, Compass, Users, Inbox, User, Star, Globe } from "lucide-react";

const BLUE = "#1877F2";

export function UserProfile() {
  return (
    <div className="flex flex-col h-screen bg-[#F0F2F5] font-['Inter'] overflow-hidden max-w-[420px] mx-auto" style={{ fontFamily: "'Inter', sans-serif" }}>
      <div className="flex-1 overflow-y-auto pb-28">
        {/* Cover Photo */}
        <div className="relative h-48">
          <img src="https://images.unsplash.com/photo-1539635278303-d4002c07eae3?w=600&q=80" alt="Cover" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          {/* Status bar area */}
          <div className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-b from-black/30 to-transparent" />
          <button className="absolute bottom-3 right-3 bg-black/40 backdrop-blur-sm text-white text-[11px] font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5">
            <Edit3 className="w-3 h-3" />
            Edit cover
          </button>
        </div>

        {/* Profile Info Block */}
        <div className="bg-white px-4 pb-4">
          {/* Avatar */}
          <div className="flex items-end justify-between -mt-12 mb-3">
            <div className="relative">
              <div className="w-24 h-24 rounded-full bg-[#1877F2] border-4 border-white flex items-center justify-center shadow-lg">
                <span className="text-white font-black text-3xl">A</span>
              </div>
              {/* Online indicator */}
              <div className="absolute bottom-1.5 right-1.5 w-5 h-5 bg-green-500 rounded-full border-3 border-white" />
            </div>
            <button className="w-9 h-9 rounded-full bg-[#F0F2F5] border border-gray-200 flex items-center justify-center mt-4">
              <Edit3 className="w-4 h-4 text-gray-600" />
            </button>
          </div>

          {/* Name + Title */}
          <div className="mb-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[22px] font-black text-gray-900">Amira Boudiaf</span>
              <CheckCircle className="w-5 h-5 text-[#1877F2] fill-[#1877F2]" />
            </div>
            <div className="text-[13px] text-gray-500 mt-0.5">Community Member · Moroccan-Canadian</div>
            <div className="flex items-center gap-1 mt-1">
              <MapPin className="w-3.5 h-3.5 text-gray-400" />
              <span className="text-[12px] text-gray-500">Toronto, ON · 342 community connections</span>
            </div>
          </div>

          {/* Stats */}
          <div className="flex border-t border-b border-gray-100 my-3 py-3">
            {[
              { value: "125", label: "Reputation" },
              { value: "3", label: "Communities" },
              { value: "8", label: "Events" },
            ].map((stat, i) => (
              <div key={stat.label} className={`flex-1 text-center ${i < 2 ? "border-r border-gray-100" : ""}`}>
                <div className="text-[20px] font-black text-gray-900">{stat.value}</div>
                <div className="text-[11px] text-gray-500 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <button className="flex-1 bg-[#1877F2] text-white flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-[13px]">
              <Edit3 className="w-4 h-4" />
              Edit Profile
            </button>
            <button className="flex-1 border-2 border-[#1877F2] text-[#1877F2] flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-[13px]">
              <MessageSquare className="w-4 h-4" />
              Messages
            </button>
            <button className="w-11 h-11 border border-gray-200 rounded-xl flex items-center justify-center">
              <MoreHorizontal className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Profile Completeness */}
        <div className="bg-white mt-2 px-4 py-3 flex items-center gap-3 relative overflow-hidden cursor-pointer">
          <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gray-100" />
          <div className="absolute bottom-0 left-0 w-4/5 h-0.5 bg-[#1877F2]" />
          <div className="w-10 h-10 rounded-full bg-[#E8F0FE] flex items-center justify-center flex-shrink-0">
            <Star className="w-5 h-5 text-[#1877F2]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-bold text-gray-900">Complete your profile (80%)</div>
            <div className="text-[11px] text-gray-500">A complete profile gets 3× more connections</div>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
        </div>

        {/* About */}
        <div className="bg-white mt-2 px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[15px] font-black text-gray-900">About</span>
            <button className="text-[13px] font-semibold text-[#1877F2]">Edit</button>
          </div>
          <div className="mb-3">
            <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-2">Languages</div>
            <div className="flex flex-wrap gap-2">
              {["🇲🇦 Arabic (Darija)", "🇫🇷 French", "🇬🇧 English"].map(lang => (
                <span key={lang} className="px-3 py-1.5 bg-[#E8F0FE] text-[#1877F2] text-[12px] font-semibold rounded-full">{lang}</span>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-2">Interests</div>
            <div className="flex flex-wrap gap-2">
              {["Food & Culture", "Immigration Law", "Entrepreneurship", "Events & Networking", "Arabic Music"].map(i => (
                <span key={i} className="px-3 py-1.5 bg-gray-100 text-gray-700 text-[11px] font-medium rounded-full">{i}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Communities */}
        <div className="bg-white mt-2 px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[15px] font-black text-gray-900">Communities</span>
            <button className="text-[13px] font-semibold text-[#1877F2]">See all</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { name: "Moroccan Diaspora", color: "#E91E8C", primary: true },
              { name: "North African Canada", color: "#1877F2", primary: false },
              { name: "Maghrebi Montreal", color: "#7C3AED", primary: false },
            ].map(c => (
              <div key={c.name} className="flex items-center gap-2 px-3 py-1.5 border border-gray-200 rounded-full">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: c.color }} />
                <span className="text-[12px] font-semibold text-gray-800">{c.name}</span>
                {c.primary && <span className="text-[9px] bg-[#E8F0FE] text-[#1877F2] font-bold px-1.5 py-0.5 rounded-full">Primary</span>}
              </div>
            ))}
          </div>
        </div>

        {/* Menu */}
        <div className="bg-white mt-2">
          {[
            { icon: Heart, label: "Saved Vendors", color: "#E91E8C" },
            { icon: Calendar, label: "My Event Tickets", color: "#F59E0B" },
            { icon: Gift, label: "Referrals & Rewards", color: "#10B981" },
            { icon: Settings, label: "Edit Profile", color: "#6B7280" },
          ].map((item, i) => (
            <div key={item.label} className={`flex items-center gap-4 px-4 py-3.5 ${i < 3 ? "border-b border-gray-50" : ""}`}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: item.color + "18" }}>
                <item.icon className="w-4.5 h-4.5" style={{ color: item.color }} />
              </div>
              <span className="flex-1 text-[14px] font-medium text-gray-900">{item.label}</span>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </div>
          ))}
        </div>

        {/* Sign Out */}
        <div className="bg-white mt-2 flex items-center justify-center gap-2 py-4">
          <LogOut className="w-4 h-4 text-red-500" />
          <span className="text-[14px] font-semibold text-red-500">Sign Out</span>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="bg-white border-t border-gray-200 px-2 pb-6 pt-1 flex items-center justify-around absolute bottom-0 left-0 right-0">
        {[
          { icon: Home, label: "Home", active: false },
          { icon: Compass, label: "Explore", active: false },
          { icon: Users, label: "Community", active: false },
          { icon: Inbox, label: "Inbox", active: false },
          { icon: User, label: "Profile", active: true },
        ].map(({ icon: Icon, label, active }) => (
          <div key={label} className="flex flex-col items-center gap-0.5">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${active ? "bg-[#E8F0FE]" : ""}`}>
              <Icon className={`w-5 h-5 ${active ? "text-[#1877F2]" : "text-gray-500"}`} />
            </div>
            <span className={`text-[9px] font-semibold ${active ? "text-[#1877F2]" : "text-gray-500"}`}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
