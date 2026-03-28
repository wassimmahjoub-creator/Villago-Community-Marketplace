export function Step1Identity() {
  return (
    <div className="min-h-screen flex flex-col" style={{ fontFamily: 'Inter, system-ui, sans-serif', background: 'linear-gradient(180deg, #FFF7ED 0%, #FFFFFF 40%)' }}>
      <div className="px-6 pt-14 pb-1">
        <div className="flex gap-1.5">
          {[0, 1, 2].map(i => (
            <div key={i} className={`flex-1 h-[3px] rounded-full ${i === 0 ? 'bg-[#F08C6A]' : 'bg-gray-200'}`} />
          ))}
        </div>
        <p className="text-center text-[13px] font-medium text-gray-400 mt-2 mb-2">Step 1 of 3</p>
      </div>

      <div className="flex-1 px-6 overflow-auto">
        <div className="flex items-center gap-2.5 bg-[#F08C6A08] rounded-[14px] px-4 py-3.5 mb-6">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F08C6A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
          <span className="flex-1 text-sm font-medium text-[#F08C6A] leading-5">This helps us connect you with your community</span>
        </div>

        <div className="mb-6">
          <p className="text-[15px] font-semibold text-gray-900 mb-1">Country of origin <span className="text-[#F08C6A]">*</span></p>
          <p className="text-[13px] text-gray-400 mb-2.5">Your birth country or primary country of origin</p>
          <button className="w-full flex items-center justify-between border border-[#F08C6A60] rounded-[14px] px-4 h-[50px]">
            <span className="text-[15px] font-medium text-[#F08C6A]">Nigeria</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
          </button>
        </div>

        <div className="mb-6">
          <p className="text-[15px] font-semibold text-gray-900 mb-1">City / Region of origin</p>
          <p className="text-[13px] text-gray-400 mb-2.5">Helps refine community matching</p>
          <div className="flex items-center gap-2.5 border border-gray-200 rounded-[14px] px-4 h-[50px]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <span className="text-[15px] text-gray-400">e.g., Casablanca, Lagos...</span>
          </div>
        </div>

        <div className="mb-6">
          <p className="text-[15px] font-semibold text-gray-900 mb-1">Languages you speak <span className="text-[#F08C6A]">*</span></p>
          <p className="text-[13px] text-gray-400 mb-2.5">Select all the languages you speak</p>
          <button className="w-full flex items-center justify-between border border-[#F08C6A60] rounded-[14px] px-4 h-[50px]">
            <span className="text-[15px] font-medium text-[#F08C6A]">2 selected</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <div className="flex flex-wrap gap-2 mt-2.5">
            {['English', 'French'].map(l => (
              <div key={l} className="flex items-center gap-1 px-3 py-1.5 bg-[#F08C6A10] rounded-full">
                <span className="text-[13px] font-medium text-[#F08C6A]">{l}</span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#F08C6A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <p className="text-[15px] font-semibold text-gray-900 mb-1">Dialects you speak</p>
          <p className="text-[13px] text-gray-400 mb-2.5">Specific dialects help find the right match</p>
          <div className="flex items-center gap-2.5 border border-gray-200 rounded-[14px] px-4 h-[50px]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            <span className="text-[15px] text-gray-400">Type a dialect and press Enter...</span>
          </div>
          <p className="text-xs text-gray-400 mt-1.5 ml-0.5">No suggestion? Type freely and press Enter.</p>
          <div className="flex flex-wrap gap-2 mt-2">
            <div className="flex items-center gap-1 px-3 py-1.5 bg-[#F08C6A10] rounded-full">
              <span className="text-[13px] font-medium text-[#F08C6A]">Igbo</span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#F08C6A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 py-3">
        <button className="w-full bg-[#F08C6A] rounded-2xl py-4 flex items-center justify-center gap-2">
          <span className="text-base font-semibold text-white">Continue</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </button>
      </div>
    </div>
  );
}
