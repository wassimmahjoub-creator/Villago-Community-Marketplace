export function Step3Role() {
  const groups = [
    { label: 'Settling In', color: '#3B82F6', expanded: true, topics: [
      { name: 'Immigration & Visas', sel: true }, { name: 'Housing & Rentals', sel: false },
      { name: 'Jobs & Careers', sel: true }, { name: 'Language Help', sel: false },
    ]},
    { label: 'Health & Wellness', color: '#22C55E', expanded: false, topics: [] },
    { label: 'Professional Services', color: '#F59E0B', expanded: true, topics: [
      { name: 'Legal Aid', sel: true }, { name: 'Finance & Banking', sel: false },
      { name: 'Money Transfers', sel: false }, { name: 'Tax & Accounting', sel: false },
    ]},
    { label: 'Family & Education', color: '#F08C6A', expanded: false, topics: [] },
    { label: 'Culture & Lifestyle', color: '#F97316', expanded: false, topics: [] },
    { label: 'Daily Life', color: '#10B981', expanded: false, topics: [] },
    { label: 'Business & Growth', color: '#A855F7', expanded: false, topics: [] },
  ];

  return (
    <div className="min-h-screen flex flex-col" style={{ fontFamily: 'Inter, system-ui, sans-serif', background: 'linear-gradient(180deg, #FFF7ED 0%, #FFFFFF 40%)' }}>
      <div className="px-6 pt-14 pb-1 flex items-center gap-2">
        <div className="w-9 h-9 flex items-center justify-center">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
        </div>
        <div className="flex-1 flex gap-1.5">
          {[0, 1, 2].map(i => (
            <div key={i} className="flex-1 h-[3px] rounded-full bg-[#F08C6A]" />
          ))}
        </div>
        <div className="w-9" />
      </div>
      <p className="text-center text-[13px] font-medium text-gray-400 mt-1 mb-2">Step 3 of 3</p>

      <div className="flex-1 px-6 overflow-auto">
        <div className="w-[56px] h-[56px] rounded-[18px] flex items-center justify-center mb-4" style={{ background: 'linear-gradient(135deg, rgba(240,140,106,0.25), rgba(240,140,106,0.15))' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#F08C6A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2 6.3-6.4 2.1 2-6.3z"/></svg>
        </div>
        <h1 className="text-[28px] font-bold text-gray-900 leading-[36px] mb-2 tracking-tight">Almost there!</h1>
        <p className="text-[15px] text-gray-500 leading-[22px] mb-5">How would you like to participate in the VillaGo community?</p>

        <div className="space-y-2.5 mb-6">
          <div className="flex items-center gap-3.5 bg-[#F08C6A04] border-[1.5px] border-[#F08C6A] rounded-2xl px-4 py-3.5">
            <div className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0" style={{ backgroundColor: '#DBEAFE' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[15px] font-semibold text-gray-900 mb-0.5">Connect with my community</div>
              <div className="text-[13px] text-gray-400">Events, questions, trusted professionals</div>
            </div>
            <div className="w-6 h-6 rounded-full bg-[#F08C6A] flex items-center justify-center shrink-0">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
          </div>

          <div className="flex items-center gap-3.5 bg-white border-[1.5px] border-gray-200 rounded-2xl px-4 py-3.5">
            <div className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0" style={{ backgroundColor: '#F3F4F6' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[15px] font-semibold text-gray-600 mb-0.5">Offer my services</div>
              <div className="text-[13px] text-gray-400">List your business, reach your community</div>
            </div>
          </div>
        </div>

        <div className="mb-1">
          <div className="text-base font-semibold text-gray-900 mb-1">What topics matter to you?</div>
          <div className="text-[13px] text-gray-400 mb-3.5">Select all that apply — this shapes your feed and recommendations</div>
        </div>

        <div className="space-y-2">
          {groups.map(g => (
            <div key={g.label} className="bg-white rounded-[14px] border border-gray-100 overflow-hidden">
              <div className="flex items-center px-3.5 py-3 gap-2.5">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: g.color }} />
                <div className="flex-1 flex items-center gap-2">
                  <span className="text-sm font-semibold text-gray-900">{g.label}</span>
                  {g.topics.filter(t => t.sel).length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md text-[11px] font-semibold" style={{ backgroundColor: g.color + '18', color: g.color }}>
                      {g.topics.filter(t => t.sel).length}
                    </span>
                  )}
                </div>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {g.expanded ? <path d="m18 15-6-6-6 6"/> : <path d="m6 9 6 6 6-6"/>}
                </svg>
              </div>
              {g.expanded && g.topics.length > 0 && (
                <div className="flex flex-wrap gap-1.5 px-3.5 pb-3">
                  {g.topics.map(t => (
                    <div
                      key={t.name}
                      className="px-3 py-2 rounded-full border flex items-center gap-1"
                      style={t.sel ? { backgroundColor: g.color + '12', borderColor: g.color } : { borderColor: '#E5E7EB', backgroundColor: '#F9FAFB' }}
                    >
                      <span className="text-xs font-medium" style={{ color: t.sel ? g.color : '#6B7280', fontWeight: t.sel ? 600 : 500 }}>{t.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 py-3">
        <button className="w-full bg-[#F08C6A] rounded-2xl py-4 flex items-center justify-center gap-2">
          <span className="text-base font-semibold text-white">Get Started</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </button>
      </div>
    </div>
  );
}
