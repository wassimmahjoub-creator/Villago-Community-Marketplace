export function Step4Role() {
  const interests = [
    { name: 'Health', color: '#3B82F6', sel: true },
    { name: 'Legal', color: '#F59E0B', sel: false },
    { name: 'Home', color: '#22C55E', sel: false },
    { name: 'Food', color: '#F97316', sel: true },
    { name: 'Finance', color: '#10B981', sel: false },
    { name: 'Education', color: '#F08C6A', sel: true },
    { name: 'Beauty', color: '#EC4899', sel: false },
  ];

  return (
    <div className="min-h-screen flex flex-col" style={{ fontFamily: 'Inter, system-ui, sans-serif', background: 'linear-gradient(180deg, #FFF7ED 0%, #FFFFFF 50%)' }}>
      <div className="px-6 pt-14 pb-1 flex items-center gap-2">
        <div className="w-9 h-9 flex items-center justify-center">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
        </div>
        <div className="flex-1 flex gap-1.5">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className={`flex-1 h-[3px] rounded-full bg-[#F08C6A]`} />
          ))}
        </div>
        <div className="w-9" />
      </div>
      <p className="text-center text-[13px] font-medium text-gray-400 mt-1 mb-1">Step 4 of 4</p>

      <div className="flex-1 px-7 pt-3 overflow-auto">
        <div className="w-[60px] h-[60px] rounded-[20px] flex items-center justify-center mb-5" style={{ background: 'linear-gradient(135deg, rgba(240,140,106,0.25), rgba(240,140,106,0.15))' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#F08C6A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2 6.3-6.4 2.1 2-6.3z"/></svg>
        </div>
        <h1 className="text-[30px] font-bold text-gray-900 leading-[38px] mb-2.5 tracking-tight">What brings you<br/>to VillaGo?</h1>
        <p className="text-base text-gray-500 leading-6 mb-6">VillaGo is where your diaspora community comes together. How would you like to participate?</p>

        <div className="space-y-3.5 mb-8">
          <div className="bg-[#F08C6A04] border-[1.5px] border-[#F08C6A] rounded-[20px] p-5 relative">
            <div className="w-[52px] h-[52px] rounded-2xl flex items-center justify-center mb-3.5" style={{ background: 'linear-gradient(135deg, #DBEAFE, #EFF6FF)' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
            <div className="text-[17px] font-semibold text-gray-900 mb-1.5">Connect with my community</div>
            <div className="text-sm text-gray-400 leading-5">Find events, ask questions, discover trusted professionals from your diaspora</div>
            <div className="absolute top-4 right-4 w-7 h-7 rounded-full bg-[#F08C6A] flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
          </div>

          <div className="bg-white border-[1.5px] border-gray-200 rounded-[20px] p-5">
            <div className="w-[52px] h-[52px] rounded-2xl flex items-center justify-center mb-3.5" style={{ background: 'linear-gradient(135deg, #F9FAFB, #F3F4F6)' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
            </div>
            <div className="text-[17px] font-semibold text-gray-600 mb-1.5">Offer my expertise</div>
            <div className="text-sm text-gray-400 leading-5">Share your skills, grow your business within the community you know best</div>
          </div>
        </div>

        <div className="mb-1.5">
          <div className="text-[17px] font-semibold text-gray-900 mb-1">Topics you care about</div>
          <div className="text-sm text-gray-400 mb-3.5">Optional — helps us personalize your feed</div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {interests.map(cat => (
            <div
              key={cat.name}
              className="flex items-center gap-2 px-4 py-2.5 rounded-[14px] border-[1.5px]"
              style={cat.sel ? { backgroundColor: cat.color + '12', borderColor: cat.color } : { borderColor: '#E5E7EB', backgroundColor: 'white' }}
            >
              <span className="text-sm" style={{ color: cat.sel ? cat.color : '#6B7280', fontWeight: cat.sel ? 600 : 500 }}>{cat.name}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="px-7 py-3">
        <button className="w-full bg-[#F08C6A] rounded-2xl py-[18px] text-center shadow-lg" style={{ boxShadow: '0 4px 12px rgba(240,140,106,0.25)' }}>
          <span className="text-[17px] font-semibold text-white">Get Started</span>
        </button>
      </div>
    </div>
  );
}
