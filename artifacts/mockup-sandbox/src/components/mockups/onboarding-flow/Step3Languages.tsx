export function Step3Languages() {
  const selected = ['English', 'French', 'Somali'];

  return (
    <div className="min-h-screen flex flex-col" style={{ fontFamily: 'Inter, system-ui, sans-serif', background: 'linear-gradient(180deg, #EFF6FF 0%, #FFFFFF 50%)' }}>
      <div className="px-6 pt-14 pb-1 flex items-center gap-2">
        <div className="w-9 h-9 flex items-center justify-center">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
        </div>
        <div className="flex-1 flex gap-1.5">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className={`flex-1 h-[3px] rounded-full ${i <= 2 ? 'bg-[#F08C6A]' : 'bg-gray-200'}`} />
          ))}
        </div>
        <div className="w-9" />
      </div>
      <p className="text-center text-[13px] font-medium text-gray-400 mt-1 mb-1">Step 3 of 4</p>

      <div className="flex-1 px-7 pt-3">
        <div className="w-[60px] h-[60px] rounded-[20px] flex items-center justify-center mb-5" style={{ background: 'linear-gradient(135deg, #DBEAFE, #BFDBFE)' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        </div>
        <h1 className="text-[30px] font-bold text-gray-900 leading-[38px] mb-2.5 tracking-tight">What languages<br/>feel like home?</h1>
        <p className="text-base text-gray-500 leading-6 mb-7">We'll match you with community members and services in your languages.</p>

        <button className="w-full flex items-center bg-[#F08C6A04] border-[1.5px] border-[#F08C6A60] rounded-2xl px-[18px] h-14 gap-3 shadow-sm">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F08C6A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
          <span className="flex-1 text-left text-base font-medium text-gray-900">3 languages selected</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </button>

        <div className="flex flex-wrap gap-2 mt-4">
          {selected.map(lang => (
            <div key={lang} className="flex items-center gap-1.5 px-3.5 py-2 bg-[#EFF6FF] rounded-full border border-[#BFDBFE]">
              <span className="text-sm font-medium text-[#2563EB]">{lang}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </div>
          ))}
        </div>
      </div>

      <div className="px-7 pb-8">
        <button className="w-full bg-[#F08C6A] rounded-2xl py-[18px] text-center shadow-lg" style={{ boxShadow: '0 4px 12px rgba(240,140,106,0.25)' }}>
          <span className="text-[17px] font-semibold text-white">Continue</span>
        </button>
      </div>
    </div>
  );
}
