import { Search, Edit, Phone, Video, ChevronLeft, Check, CheckCheck, Smile, Image as ImageIcon, Mic, Send, Home, Compass, Users, Inbox, User } from "lucide-react";

const BLUE = "#1877F2";

const conversations = [
  { id: 1, name: "globalys Catering", color: "#D97706", initial: "G", preview: "20% off first order — use code WELCO…", time: "2m", unread: 3, online: true },
  { id: 2, name: "Sarah from Morocco 🇲🇦", color: "#E91E8C", initial: "S", preview: "Thanks for the referral! She was amazing ✨", time: "1h", unread: 0, online: true },
  { id: 3, name: "Community Helper Bot 🤖", color: "#1877F2", initial: "C", preview: "Your question got 3 new answers! Check…", time: "3h", unread: 1, online: false },
  { id: 4, name: "Amira Law Office", color: "#7C3AED", initial: "A", preview: "I'll need your passport copy and the…", time: "1d", unread: 0, online: false },
  { id: 5, name: "Ali from Montreal", color: "#059669", initial: "A", preview: "Do you offer halal-certified catering?", time: "2d", unread: 0, online: false },
  { id: 6, name: "Montreal Events Group", color: "#4F46E5", initial: "M", preview: "New event near you: Maghrebi Dev…", time: "3d", unread: 0, online: false },
];

const messages = [
  { id: 1, from: "other", text: "Salam! I saw your review of globalys — are they good for a wedding?", time: "10:21 AM" },
  { id: 2, from: "me", text: "Yes! Absolutely amazing! We used them for our Eid dinner and the tagine was exactly like home 🧡", time: "10:23 AM", read: true },
  { id: 3, from: "other", text: "Oh wow! Do they speak Arabic? My parents don't speak much French or English 😅", time: "10:24 AM" },
  { id: 4, from: "me", text: "Yes they speak Darija! The owner is from Marrakech. Definitely give them a call 📞", time: "10:25 AM", read: true },
  { id: 5, from: "other", text: "Perfect! Do you have their WhatsApp number?", time: "10:26 AM" },
  { id: 6, from: "me", text: "I'll send you their VillaGo profile link — they have all contact info there 👌", time: "10:27 AM", read: false },
  { id: 7, from: "other", text: "Thanks so much! You're the best! 🙏✨", time: "10:28 AM" },
];

export function MessagesInbox() {
  return (
    <div className="flex flex-col h-screen bg-white font-['Inter'] overflow-hidden max-w-[420px] mx-auto" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* ── HEADER ── */}
      <div className="bg-white px-4 pt-10 pb-2 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-[22px] font-black text-gray-900">Inbox</h1>
          <button className="w-9 h-9 bg-[#E8F0FE] rounded-full flex items-center justify-center">
            <Edit className="w-4 h-4 text-[#1877F2]" />
          </button>
        </div>
        <div className="bg-[#F0F2F5] rounded-full flex items-center gap-2 px-4 py-2.5">
          <Search className="w-4 h-4 text-gray-400" />
          <span className="text-[13px] text-gray-400">Search conversations…</span>
        </div>
      </div>

      {/* Active Now */}
      <div className="px-4 py-3 border-b border-gray-100">
        <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-2">Active Now</div>
        <div className="flex gap-4 overflow-x-auto no-scrollbar">
          {conversations.filter(c => c.online).map(c => (
            <div key={c.id} className="flex flex-col items-center gap-1 flex-shrink-0">
              <div className="relative">
                <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold" style={{ background: c.color }}>
                  {c.initial}
                </div>
                <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white" />
              </div>
              <span className="text-[10px] text-gray-500 font-medium max-w-[48px] text-center truncate">{c.name.split(" ")[0]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto">
        {conversations.map(c => (
          <div key={c.id} className={`flex items-center gap-3 px-4 py-3 border-b border-gray-50 cursor-pointer hover:bg-gray-50 ${c.id === 2 ? "bg-blue-50/30" : ""}`}>
            {/* Avatar */}
            <div className="relative flex-shrink-0">
              <div className="w-13 h-13 w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-lg" style={{ background: c.color }}>
                {c.initial}
              </div>
              {c.online && <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white" />}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-0.5">
                <span className={`text-[14px] ${c.unread > 0 ? "font-black text-gray-900" : "font-semibold text-gray-800"}`}>{c.name}</span>
                <span className={`text-[11px] ${c.unread > 0 ? "text-[#1877F2] font-bold" : "text-gray-400"}`}>{c.time}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className={`text-[12px] truncate flex-1 ${c.unread > 0 ? "text-gray-900 font-medium" : "text-gray-500"}`}>{c.preview}</span>
                {c.unread > 0 && (
                  <div className="w-5 h-5 bg-[#1877F2] rounded-full flex items-center justify-center ml-2 flex-shrink-0">
                    <span className="text-white text-[10px] font-black">{c.unread}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── ACTIVE CHAT (previewed at the bottom like Messenger "active thread" floating) ── */}
      <div className="border-t-2 border-gray-100 bg-white">
        {/* Chat header mini */}
        <div className="flex items-center gap-2 px-4 py-2 border-b border-gray-100">
          <ChevronLeft className="w-5 h-5 text-[#1877F2]" />
          <div className="relative">
            <div className="w-9 h-9 rounded-full bg-[#E91E8C] flex items-center justify-center text-white font-bold text-sm">S</div>
            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border border-white" />
          </div>
          <div className="flex-1">
            <div className="text-[13px] font-bold text-gray-900">Sarah from Morocco 🇲🇦</div>
            <div className="text-[10px] text-green-500 font-medium">Active now</div>
          </div>
          <Phone className="w-4.5 h-4.5 w-5 h-5 text-[#1877F2]" />
          <Video className="w-5 h-5 text-[#1877F2]" />
        </div>

        {/* Messages preview */}
        <div className="px-3 py-2 flex flex-col gap-2 max-h-36 overflow-y-auto">
          {messages.slice(-3).map(m => (
            <div key={m.id} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
              {m.from === "other" && (
                <div className="w-6 h-6 rounded-full bg-[#E91E8C] flex items-center justify-center text-white text-[10px] font-bold mr-1.5 flex-shrink-0 self-end">S</div>
              )}
              <div className={`max-w-[75%] px-3 py-2 rounded-2xl text-[12px] leading-relaxed ${m.from === "me" ? "bg-[#1877F2] text-white rounded-br-sm" : "bg-gray-100 text-gray-900 rounded-bl-sm"}`}>
                {m.text}
              </div>
              {m.from === "me" && (
                <div className="flex items-end ml-1 mb-0.5">
                  {m.read ? <CheckCheck className="w-3 h-3 text-[#1877F2]" /> : <Check className="w-3 h-3 text-gray-400" />}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Input */}
        <div className="flex items-center gap-2 px-3 pb-4 pt-1.5">
          <button className="w-8 h-8 rounded-full bg-[#E8F0FE] flex items-center justify-center">
            <ImageIcon className="w-4 h-4 text-[#1877F2]" />
          </button>
          <div className="flex-1 bg-[#F0F2F5] rounded-full flex items-center gap-2 px-3 py-2">
            <span className="text-[12px] text-gray-400 flex-1">Message Sarah…</span>
            <Smile className="w-4 h-4 text-gray-400" />
          </div>
          <button className="w-8 h-8 rounded-full bg-[#1877F2] flex items-center justify-center">
            <Mic className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="bg-white border-t border-gray-200 px-2 pb-6 pt-1 flex items-center justify-around">
        {[
          { icon: Home, label: "Home", active: false },
          { icon: Compass, label: "Explore", active: false },
          { icon: Users, label: "Community", active: false },
          { icon: Inbox, label: "Inbox", active: true, badge: 4 },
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
