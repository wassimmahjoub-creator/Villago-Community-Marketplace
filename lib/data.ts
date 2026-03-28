export type CommunityType = 'identity' | 'indigenous' | 'migration' | 'diaspora' | 'religion' | 'life_stage' | 'accessibility' | 'nationality' | 'language';

export interface Community {
  id: string;
  name: string;
  type: CommunityType;
  color: string;
  icon: string;
}

export const COMMUNITY_GROUPS: { type: CommunityType; label: string; icon: string; color: string }[] = [
  { type: 'identity', label: 'Identity', icon: 'heart', color: '#A855F7' },
  { type: 'indigenous', label: 'Indigenous', icon: 'feather', color: '#65A30D' },
  { type: 'migration', label: 'Migration Status', icon: 'shield', color: '#0EA5E9' },
  { type: 'diaspora', label: 'Diaspora', icon: 'globe', color: '#F59E0B' },
  { type: 'religion', label: 'Religion & Culture', icon: 'star', color: '#8B5CF6' },
  { type: 'life_stage', label: 'Life Stage', icon: 'users', color: '#F97316' },
  { type: 'accessibility', label: 'Accessibility', icon: 'shield', color: '#EC4899' },
];

export const COUNTRIES = [
  'Afghanistan','Albania','Algeria','Andorra','Angola','Antigua & Barbuda','Argentina','Armenia','Australia','Austria','Azerbaijan',
  'Bahamas','Bahrain','Bangladesh','Barbados','Belarus','Belgium','Belize','Benin','Bhutan','Bolivia','Bosnia & Herzegovina','Botswana','Brazil','Brunei','Bulgaria','Burkina Faso','Burundi',
  'Cabo Verde','Cambodia','Cameroon','Canada','Central African Republic','Chad','Chile','China','Colombia','Comoros','Congo (DRC)','Congo (Republic)','Costa Rica','Croatia','Cuba','Cyprus','Czech Republic',
  'Denmark','Djibouti','Dominica','Dominican Republic',
  'East Timor','Ecuador','Egypt','El Salvador','Equatorial Guinea','Eritrea','Estonia','Eswatini','Ethiopia',
  'Fiji','Finland','France',
  'Gabon','Gambia','Georgia','Germany','Ghana','Greece','Grenada','Guatemala','Guinea','Guinea-Bissau','Guyana',
  'Haiti','Honduras','Hungary',
  'Iceland','India','Indonesia','Iran','Iraq','Ireland','Israel','Italy','Ivory Coast',
  'Jamaica','Japan','Jordan',
  'Kazakhstan','Kenya','Kiribati','Kosovo','Kuwait','Kyrgyzstan',
  'Laos','Latvia','Lebanon','Lesotho','Liberia','Libya','Liechtenstein','Lithuania','Luxembourg',
  'Madagascar','Malawi','Malaysia','Maldives','Mali','Malta','Marshall Islands','Mauritania','Mauritius','Mexico','Micronesia','Moldova','Monaco','Mongolia','Montenegro','Morocco','Mozambique','Myanmar',
  'Namibia','Nauru','Nepal','Netherlands','New Zealand','Nicaragua','Niger','Nigeria','North Korea','North Macedonia','Norway',
  'Oman',
  'Pakistan','Palau','Palestine','Panama','Papua New Guinea','Paraguay','Peru','Philippines','Poland','Portugal',
  'Qatar',
  'Romania','Russia','Rwanda',
  'Saint Kitts & Nevis','Saint Lucia','Saint Vincent & the Grenadines','Samoa','San Marino','Sao Tome & Principe','Saudi Arabia','Senegal','Serbia','Seychelles','Sierra Leone','Singapore','Slovakia','Slovenia','Solomon Islands','Somalia','South Africa','South Korea','South Sudan','Spain','Sri Lanka','Sudan','Suriname','Sweden','Switzerland','Syria',
  'Taiwan','Tajikistan','Tanzania','Thailand','Togo','Tonga','Trinidad & Tobago','Tunisia','Turkey','Turkmenistan','Tuvalu',
  'Uganda','Ukraine','United Arab Emirates','United Kingdom','United States','Uruguay','Uzbekistan',
  'Vanuatu','Vatican City','Venezuela','Vietnam',
  'Yemen',
  'Zambia','Zimbabwe',
];

export const COMMON_LANGUAGES = [
  'Afrikaans','Albanian','Amharic','Arabic','Armenian','Assamese','Azerbaijani',
  'Bambara','Basque','Belarusian','Bengali','Bosnian','Bulgarian','Burmese',
  'Cantonese','Catalan','Cebuano','Chichewa','Croatian','Czech',
  'Danish','Dari','Dutch','Dzongkha',
  'English','Estonian','Ewe',
  'Fijian','Filipino','Finnish','French','Fula',
  'Galician','Georgian','German','Greek','Guarani','Gujarati',
  'Haitian Creole','Hausa','Hebrew','Hindi','Hmong','Hungarian',
  'Icelandic','Igbo','Indonesian','Irish','Italian',
  'Japanese','Javanese',
  'Kannada','Kazakh','Khmer','Kinyarwanda','Kirundi','Korean','Kurdish','Kyrgyz',
  'Lao','Latvian','Lingala','Lithuanian','Luganda','Luxembourgish',
  'Macedonian','Malagasy','Malay','Malayalam','Maltese','Mandarin','Maori','Marathi','Mongolian','Mooré',
  'Ndebele','Nepali','Norwegian',
  'Odia','Oromo',
  'Pashto','Persian (Farsi)','Polish','Portuguese','Punjabi',
  'Quechua',
  'Romanian','Romansh','Russian',
  'Samoan','Serbian','Sesotho','Shona','Sindhi','Sinhala','Slovak','Slovenian','Somali','Spanish','Sundanese','Swahili','Swedish',
  'Tagalog','Tajik','Tamil','Tatar','Telugu','Thai','Tibetan','Tigrinya','Tongan','Turkish','Turkmen','Twi',
  'Ukrainian','Urdu','Uyghur','Uzbek',
  'Vietnamese',
  'Welsh','Wolof',
  'Xhosa',
  'Yiddish','Yoruba',
  'Zulu',
];

export interface VendorProfile {
  id: string;
  name: string;
  title: string;
  businessName: string;
  avatar: string;
  rating: number;
  reviewCount: number;
  description: string;
  services: string[];
  languages: string[];
  location: string;
  phone: string;
  isVerified: boolean;
  matchScore: number;
  communityConfirmations: number;
  communities: string[];
  culturalExpertise: string[];
  isOpenNow: boolean;
  consultationFee: number;
}

export interface Review {
  id: string;
  vendorId: string;
  userName: string;
  userAvatar: string;
  rating: number;
  content: string;
  culturalTags: string[];
  createdAt: string;
}

export interface ServiceCategory {
  id: string;
  name: string;
  icon: string;
  iconFamily: string;
  color: string;
  group?: string;
}

export const COMMUNITIES: Community[] = [
  { id: '1', name: 'Somali', type: 'nationality', color: '#3B82F6', icon: 'globe' },
  { id: '2', name: 'Ethiopian', type: 'nationality', color: '#3B82F6', icon: 'globe' },
  { id: '3', name: 'Nigerian', type: 'nationality', color: '#3B82F6', icon: 'globe' },
  { id: '4', name: 'Haitian', type: 'nationality', color: '#3B82F6', icon: 'globe' },
  { id: '5', name: 'French-speaking', type: 'language', color: '#22C55E', icon: 'message-circle' },
  { id: '6', name: 'Arabic-speaking', type: 'language', color: '#22C55E', icon: 'message-circle' },
  { id: '7', name: 'Swahili', type: 'language', color: '#22C55E', icon: 'message-circle' },
  { id: '8', name: 'Spanish-speaking', type: 'language', color: '#22C55E', icon: 'message-circle' },
  { id: '9', name: 'LGBTQ+', type: 'identity', color: '#8B5CF6', icon: 'heart' },
  { id: '10', name: 'Muslim', type: 'identity', color: '#8B5CF6', icon: 'heart' },
  { id: '11', name: 'Newcomer', type: 'life_stage', color: '#F97316', icon: 'star' },
  { id: '12', name: 'Student', type: 'life_stage', color: '#F97316', icon: 'book-open' },
  { id: '13', name: 'Parent', type: 'life_stage', color: '#F97316', icon: 'users' },
  { id: '14', name: 'Refugee', type: 'life_stage', color: '#F97316', icon: 'shield' },
];

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  { id: '1', name: 'Immigration & Visas', icon: 'file-text', iconFamily: 'Feather', color: '#3B82F6', group: 'Settling In' },
  { id: '2', name: 'Housing & Rentals', icon: 'home', iconFamily: 'Feather', color: '#3B82F6', group: 'Settling In' },
  { id: '3', name: 'Jobs & Careers', icon: 'briefcase', iconFamily: 'Feather', color: '#3B82F6', group: 'Settling In' },
  { id: '4', name: 'Language Help', icon: 'message-circle', iconFamily: 'Feather', color: '#3B82F6', group: 'Settling In' },
  { id: '5', name: 'Healthcare', icon: 'heart', iconFamily: 'Feather', color: '#22C55E', group: 'Health & Wellness' },
  { id: '6', name: 'Mental Health', icon: 'smile', iconFamily: 'Feather', color: '#22C55E', group: 'Health & Wellness' },
  { id: '7', name: 'Fitness & Wellness', icon: 'activity', iconFamily: 'Feather', color: '#22C55E', group: 'Health & Wellness' },
  { id: '8', name: 'Legal Aid', icon: 'shield', iconFamily: 'Feather', color: '#F59E0B', group: 'Professional Services' },
  { id: '9', name: 'Finance & Banking', icon: 'dollar-sign', iconFamily: 'Feather', color: '#F59E0B', group: 'Professional Services' },
  { id: '10', name: 'Money Transfers', icon: 'send', iconFamily: 'Feather', color: '#F59E0B', group: 'Professional Services' },
  { id: '11', name: 'Tax & Accounting', icon: 'clipboard', iconFamily: 'Feather', color: '#F59E0B', group: 'Professional Services' },
  { id: '12', name: 'Education & Tutoring', icon: 'book', iconFamily: 'Feather', color: '#F08C6A', group: 'Family & Education' },
  { id: '13', name: 'Childcare & Parenting', icon: 'users', iconFamily: 'Feather', color: '#F08C6A', group: 'Family & Education' },
  { id: '14', name: 'Schools & Programs', icon: 'book-open', iconFamily: 'Feather', color: '#F08C6A', group: 'Family & Education' },
  { id: '15', name: 'Cultural Food & Grocery', icon: 'coffee', iconFamily: 'Feather', color: '#F97316', group: 'Culture & Lifestyle' },
  { id: '16', name: 'Beauty & Hair', icon: 'scissors', iconFamily: 'Feather', color: '#EC4899', group: 'Culture & Lifestyle' },
  { id: '17', name: 'Cultural Events', icon: 'calendar', iconFamily: 'Feather', color: '#F97316', group: 'Culture & Lifestyle' },
  { id: '18', name: 'Religious Services', icon: 'star', iconFamily: 'Feather', color: '#8B5CF6', group: 'Culture & Lifestyle' },
  { id: '19', name: 'Home Services', icon: 'tool', iconFamily: 'Feather', color: '#10B981', group: 'Daily Life' },
  { id: '20', name: 'Transportation', icon: 'truck', iconFamily: 'Feather', color: '#10B981', group: 'Daily Life' },
  { id: '21', name: 'Technology & IT', icon: 'monitor', iconFamily: 'Feather', color: '#10B981', group: 'Daily Life' },
  { id: '22', name: 'Entrepreneurship', icon: 'trending-up', iconFamily: 'Feather', color: '#A855F7', group: 'Business & Growth' },
  { id: '23', name: 'Networking', icon: 'link', iconFamily: 'Feather', color: '#A855F7', group: 'Business & Growth' },
  { id: '24', name: 'Community Support', icon: 'heart', iconFamily: 'Feather', color: '#A855F7', group: 'Business & Growth' },
];

export const INTEREST_GROUPS: { label: string; color: string; icon: string }[] = [
  { label: 'Settling In', color: '#3B82F6', icon: 'compass' },
  { label: 'Health & Wellness', color: '#22C55E', icon: 'heart' },
  { label: 'Professional Services', color: '#F59E0B', icon: 'briefcase' },
  { label: 'Family & Education', color: '#F08C6A', icon: 'book-open' },
  { label: 'Culture & Lifestyle', color: '#F97316', icon: 'music' },
  { label: 'Daily Life', color: '#10B981', icon: 'home' },
  { label: 'Business & Growth', color: '#A855F7', icon: 'trending-up' },
];

export const VENDORS: VendorProfile[] = [
  {
    id: '1',
    name: 'Amina Hassan',
    title: 'Immigration Attorney',
    businessName: 'Hassan Legal Services',
    avatar: 'https://i.pravatar.cc/150?img=1',
    rating: 4.9,
    reviewCount: 127,
    description: 'Specializing in immigration law with 12 years of experience serving the East African diaspora community. I understand the unique challenges newcomers face and provide culturally sensitive legal guidance.',
    services: ['Immigration', 'Legal', 'Consultation'],
    languages: ['English', 'Somali', 'Arabic'],
    location: 'Toronto, ON',
    phone: '+1 (416) 555-0142',
    isVerified: true,
    matchScore: 98,
    communityConfirmations: 42,
    communities: ['Somali', 'Arabic-speaking'],
    culturalExpertise: ['East African Immigration', 'Family Reunification', 'Refugee Claims'],
    isOpenNow: true,
    consultationFee: 75,
  },
  {
    id: '2',
    name: 'Jean-Pierre Dubois',
    title: 'Family Physician',
    businessName: 'Dubois Family Clinic',
    avatar: 'https://i.pravatar.cc/150?img=3',
    rating: 4.8,
    reviewCount: 89,
    description: 'French-speaking family physician dedicated to providing culturally sensitive healthcare. Experienced with newcomer health screenings and mental health support.',
    services: ['Health', 'Mental Health', 'Family Medicine'],
    languages: ['English', 'French', 'Creole'],
    location: 'Montreal, QC',
    phone: '+1 (514) 555-0198',
    isVerified: true,
    matchScore: 92,
    communityConfirmations: 35,
    communities: ['French-speaking', 'Haitian'],
    culturalExpertise: ['Newcomer Health', 'Mental Health', 'Family Care'],
    isOpenNow: true,
    consultationFee: 0,
  },
  {
    id: '3',
    name: 'Fatima Al-Rashid',
    title: 'Financial Advisor',
    businessName: 'Al-Rashid Financial',
    avatar: 'https://i.pravatar.cc/150?img=5',
    rating: 4.7,
    reviewCount: 64,
    description: 'Halal-compliant financial planning and investment advice. Helping newcomers build wealth while respecting cultural and religious values.',
    services: ['Finance', 'Investment', 'Tax Planning'],
    languages: ['English', 'Arabic', 'Urdu'],
    location: 'Ottawa, ON',
    phone: '+1 (613) 555-0176',
    isVerified: true,
    matchScore: 88,
    communityConfirmations: 28,
    communities: ['Arabic-speaking', 'Muslim'],
    culturalExpertise: ['Halal Finance', 'Newcomer Banking', 'Tax Planning'],
    isOpenNow: false,
    consultationFee: 50,
  },
  {
    id: '4',
    name: 'Kwame Asante',
    title: 'Real Estate Agent',
    businessName: 'Asante Realty',
    avatar: 'https://i.pravatar.cc/150?img=7',
    rating: 4.6,
    reviewCount: 51,
    description: 'Helping African diaspora families find their dream homes. Understanding the unique needs of newcomer families in the Canadian housing market.',
    services: ['Home', 'Real Estate', 'Consulting'],
    languages: ['English', 'Twi', 'French'],
    location: 'Calgary, AB',
    phone: '+1 (403) 555-0134',
    isVerified: false,
    matchScore: 85,
    communityConfirmations: 19,
    communities: ['Nigerian'],
    culturalExpertise: ['Newcomer Housing', 'Family Homes', 'Investment Properties'],
    isOpenNow: true,
    consultationFee: 0,
  },
  {
    id: '5',
    name: 'Maria Santos',
    title: 'Career Counselor',
    businessName: 'New Horizons Career Services',
    avatar: 'https://i.pravatar.cc/150?img=9',
    rating: 4.9,
    reviewCount: 103,
    description: 'Specializing in career transitions for newcomers. Credential recognition, resume building, and interview preparation with cultural context.',
    services: ['Education', 'Career', 'Mentoring'],
    languages: ['English', 'Spanish', 'Portuguese'],
    location: 'Vancouver, BC',
    phone: '+1 (604) 555-0167',
    isVerified: true,
    matchScore: 94,
    communityConfirmations: 38,
    communities: ['Spanish-speaking', 'Newcomer'],
    culturalExpertise: ['Credential Recognition', 'Career Transition', 'Mentoring'],
    isOpenNow: true,
    consultationFee: 40,
  },
  {
    id: '6',
    name: 'Yusuf Ahmed',
    title: 'Tax Accountant',
    businessName: 'Ahmed Accounting',
    avatar: 'https://i.pravatar.cc/150?img=11',
    rating: 4.5,
    reviewCount: 38,
    description: 'Tax preparation and financial planning for newcomers. Understanding international tax obligations and benefits available to new Canadians.',
    services: ['Finance', 'Tax', 'Accounting'],
    languages: ['English', 'Somali', 'Swahili'],
    location: 'Edmonton, AB',
    phone: '+1 (780) 555-0123',
    isVerified: true,
    matchScore: 91,
    communityConfirmations: 24,
    communities: ['Somali', 'Swahili'],
    culturalExpertise: ['Newcomer Tax', 'Small Business', 'Financial Literacy'],
    isOpenNow: false,
    consultationFee: 60,
  },
];

export const REVIEWS: Review[] = [
  {
    id: '1',
    vendorId: '1',
    userName: 'Ibrahim M.',
    userAvatar: 'https://i.pravatar.cc/150?img=12',
    rating: 5,
    content: 'Amina was incredible. She understood my immigration case perfectly and spoke to me in Somali which made everything so much easier. Highly recommend to anyone from our community.',
    culturalTags: ['Speaks my language', 'Culturally sensitive', 'Highly professional'],
    createdAt: '2024-02-15',
  },
  {
    id: '2',
    vendorId: '1',
    userName: 'Halima A.',
    userAvatar: 'https://i.pravatar.cc/150?img=16',
    rating: 5,
    content: 'She helped my entire family with our permanent residency applications. Her understanding of our cultural background made the whole process feel safe and comfortable.',
    culturalTags: ['Great for families', 'Understands background', 'Fast response'],
    createdAt: '2024-01-28',
  },
  {
    id: '3',
    vendorId: '1',
    userName: 'Ahmed K.',
    userAvatar: 'https://i.pravatar.cc/150?img=14',
    rating: 4,
    content: 'Very knowledgeable about immigration law. The office was a bit busy but she still gave me thorough attention. Would definitely go back.',
    culturalTags: ['Highly professional', 'Speaks my language'],
    createdAt: '2024-01-10',
  },
  {
    id: '4',
    vendorId: '2',
    userName: 'Marie L.',
    userAvatar: 'https://i.pravatar.cc/150?img=20',
    rating: 5,
    content: 'Dr. Dubois is the best family doctor I have found since arriving in Canada. He speaks French and Creole which is so important for my parents who do not speak English.',
    culturalTags: ['Speaks my language', 'Great for families', 'Culturally sensitive'],
    createdAt: '2024-02-20',
  },
  {
    id: '5',
    vendorId: '5',
    userName: 'Carlos R.',
    userAvatar: 'https://i.pravatar.cc/150?img=22',
    rating: 5,
    content: 'Maria helped me get my engineering credentials recognized in Canada. Without her guidance, I would still be working odd jobs. She changed my life.',
    culturalTags: ['Understands background', 'Highly professional', 'Fast response'],
    createdAt: '2024-03-01',
  },
];

export const CULTURAL_TAG_COLORS: Record<string, string> = {
  'Speaks my language': '#3B82F6',
  'Culturally sensitive': '#8B5CF6',
  'Highly professional': '#F08C6A',
  'Great for families': '#F97316',
  'Fast response': '#22C55E',
  'Understands background': '#EC4899',
};
