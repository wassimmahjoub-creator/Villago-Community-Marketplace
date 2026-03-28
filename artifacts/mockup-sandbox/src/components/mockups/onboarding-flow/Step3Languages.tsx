export function Step3Languages() {
  const languages = [
    'English', 'French', 'Spanish', 'Arabic', 'Portuguese', 'Mandarin', 'Cantonese',
    'Hindi', 'Urdu', 'Bengali', 'Punjabi', 'Tamil', 'Tagalog', 'Vietnamese',
    'Korean', 'Japanese', 'Somali', 'Swahili', 'Amharic', 'Tigrinya', 'Oromo',
    'Yoruba', 'Igbo', 'Hausa', 'Twi',
  ];
  const selected = ['English', 'French', 'Somali'];

  return (
    <div className="min-h-screen bg-[#FFFBF8] flex flex-col" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div className="px-5 pt-14 pb-2 flex items-center gap-3">
        <div className="w-9 h-9 flex items-center justify-center">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
        </div>
        <div className="flex-1 flex items-center gap-2">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className={`flex-1 rounded-full ${i <= 2 ? (i === 2 ? 'h-1.5 bg-[#F08C6A]' : 'h-1 bg-[#F08C6A]') : 'h-1 bg-gray-200'}`} />
          ))}
        </div>
        <div className="w-9" />
      </div>

      <div className="flex-1 px-6 pt-4 overflow-auto">
        <div className="w-[52px] h-[52px] rounded-2xl bg-[#DBEAFE] flex items-center justify-center mb-4">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        </div>
        <h1 className="text-[28px] font-bold text-gray-900 leading-[36px] mb-2">What languages<br/>feel like home?</h1>
        <p className="text-[15px] text-gray-500 leading-[22px] mb-5">Select all the languages you speak. We'll match you with providers who speak your language.</p>

        <div className="flex items-center bg-white rounded-[14px] px-3.5 h-12 border border-gray-200 mb-4 gap-2.5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <span className="text-[15px] text-gray-400">Search languages...</span>
        </div>

        <div className="flex items-center gap-2 mb-3 overflow-x-auto">
          {selected.map(lang => (
            <div key={lang} className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F08C6A12] rounded-2xl shrink-0">
              <span className="text-[13px] font-medium text-[#F08C6A]">{lang}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F08C6A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2.5">
          {languages.map(lang => {
            const isSel = selected.includes(lang);
            return (
              <div
                key={lang}
                className={`px-4 py-2.5 rounded-full border-[1.5px] ${
                  isSel ? 'border-[#3B82F6] bg-[#EFF6FF]' : 'border-gray-200 bg-white'
                }`}
              >
                <span className={`text-sm font-medium ${isSel ? 'text-[#3B82F6] font-semibold' : 'text-gray-700'}`}>{lang}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="px-6 py-3 bg-[#FFFBF8]">
        <button className="w-full bg-[#F08C6A] rounded-2xl py-[18px] flex items-center justify-center gap-2">
          <span className="text-[17px] font-semibold text-white">Continue</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </button>
      </div>
    </div>
  );
}
