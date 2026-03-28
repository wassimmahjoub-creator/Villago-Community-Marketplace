export function Step4Role() {
  const interests = [
    { name: 'Health', icon: '♡', color: '#3B82F6', selected: true },
    { name: 'Legal', icon: '⊞', color: '#F59E0B', selected: true },
    { name: 'Home', icon: '⚙', color: '#22C55E', selected: false },
    { name: 'Food', icon: '☕', color: '#F97316', selected: false },
    { name: 'Finance', icon: '$', color: '#10B981', selected: false },
    { name: 'Education', icon: '📖', color: '#F08C6A', selected: true },
    { name: 'Beauty', icon: '✂', color: '#EC4899', selected: false },
  ];

  return (
    <div className="min-h-screen bg-[#FFFBF8] flex flex-col" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div className="px-5 pt-14 pb-2 flex items-center gap-3">
        <div className="w-9 h-9 flex items-center justify-center">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
        </div>
        <div className="flex-1 flex items-center gap-2">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className={`flex-1 rounded-full ${i === 3 ? 'h-1.5 bg-[#F08C6A]' : 'h-1 bg-[#F08C6A]'}`} />
          ))}
        </div>
        <div className="w-9" />
      </div>

      <div className="flex-1 px-6 pt-4 overflow-auto">
        <div className="w-[52px] h-[52px] rounded-2xl flex items-center justify-center mb-4" style={{ backgroundColor: '#F08C6A18' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#F08C6A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2 6.3-6.4 2.1 2-6.3z"/></svg>
        </div>
        <h1 className="text-[28px] font-bold text-gray-900 leading-[36px] mb-2">How will you<br/>use VillaGo?</h1>
        <p className="text-[15px] text-gray-500 leading-[22px] mb-5">Choose your role and what services interest you.</p>

        <div className="space-y-3 mb-6">
          <div className="flex items-center bg-[#F08C6A08] border-[1.5px] border-[#F08C6A] rounded-2xl p-4 gap-3.5">
            <div className="w-12 h-12 rounded-[14px] bg-[#DBEAFE] flex items-center justify-center">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            </div>
            <div className="flex-1">
              <div className="text-base font-semibold text-gray-900">Looking for services</div>
              <div className="text-[13px] text-gray-500 mt-0.5">Find trusted community professionals</div>
            </div>
            <div className="w-[26px] h-[26px] rounded-full bg-[#F08C6A] flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
          </div>

          <div className="flex items-center bg-white border-[1.5px] border-gray-200 rounded-2xl p-4 gap-3.5">
            <div className="w-12 h-12 rounded-[14px] bg-[#FEF3C7] flex items-center justify-center">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
            </div>
            <div className="flex-1">
              <div className="text-base font-semibold text-gray-900">I offer services</div>
              <div className="text-[13px] text-gray-500 mt-0.5">Grow your business in the community</div>
            </div>
          </div>
        </div>

        <h3 className="text-[15px] font-semibold text-gray-900 mb-3">What services interest you?</h3>
        <div className="flex flex-wrap gap-2.5">
          {interests.map(cat => (
            <div
              key={cat.name}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border-[1.5px] ${
                cat.selected ? '' : 'border-gray-200 bg-white'
              }`}
              style={cat.selected ? { backgroundColor: cat.color + '15', borderColor: cat.color + '40' } : {}}
            >
              <span style={{ color: cat.selected ? cat.color : '#9CA3AF' }}>{cat.icon}</span>
              <span className={`text-sm font-medium ${cat.selected ? 'font-semibold' : 'text-gray-500'}`} style={cat.selected ? { color: cat.color } : {}}>
                {cat.name}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 py-3 bg-[#FFFBF8]">
        <button className="w-full bg-[#F08C6A] rounded-2xl py-[18px] flex items-center justify-center gap-2">
          <span className="text-[17px] font-semibold text-white">Get Started</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </button>
      </div>
    </div>
  );
}
