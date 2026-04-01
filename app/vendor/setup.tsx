import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  ActivityIndicator,
  ScrollView,
  findNodeHandle,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { apiRequest, apiUpload } from '@/lib/query-client';
import { useApp } from '@/lib/store';
import { useToast } from '@/components/Toast';
import Colors from '@/constants/colors';
import { COUNTRIES, COMMON_LANGUAGES, COMMUNITY_GROUPS, INTEREST_GROUPS, getLanguagesForCountry, getDialectsForCountry } from '@/lib/data';

const LANGUAGE_OPTIONS = [...COMMON_LANGUAGES, 'American Sign Language', 'Other'];

const DIALECT_SUGGESTIONS = [
  'Darija (Moroccan Arabic)','Algerian Arabic','Tunisian Arabic','Egyptian Arabic','Syrian Arabic','Lebanese Arabic','Iraqi Arabic','Gulf Arabic',
  'Wolof','Pulaar','Mandinka','Bambara','Soninke','Lingala','Kikongo',
  'Yoruba','Igbo','Hausa','Twi/Akan','Ewe','Fon',
  'Haitian Creole','Martinican Creole','Guadeloupean Creole',
  'Tamazight','Kabyle','Tachelhit','Rifian',
  'Punjabi','Gujarati','Bengali','Tamil','Telugu','Malayalam','Kannada','Marathi',
  'Cantonese','Hokkien','Teochew','Shanghainese',
  'Kurdish (Kurmanji)','Kurdish (Sorani)','Azerbaijani',
  'Quechua','Guarani','Nahuatl',
  'Patois (Jamaican)','Bajan Creole','Trinidadian Creole',
  'Dari','Hazaragi','Balochi','Sindhi',
  'Cebuano','Ilocano','Hiligaynon',
];

const PROFESSION_CATEGORIES = [
  {
    id: 'legal', name: 'Legal', icon: 'briefcase' as const,
    specialties: ['Immigration Lawyer','Immigration Consultant','Notary','Business Lawyer','Family Mediator','Criminal Defense','Civil Rights Attorney','Tax Attorney'],
  },
  {
    id: 'health', name: 'Healthcare', icon: 'heart' as const,
    specialties: ['Family Doctor','Dentist','Psychologist/Therapist','Pharmacist','Midwife','Nurse Practitioner','Nutritionist','Physical Therapist','Psychiatrist'],
  },
  {
    id: 'finance', name: 'Finance', icon: 'dollar-sign' as const,
    specialties: ['Accountant/CPA','Financial Advisor','Mortgage Broker','Tax Planner','Bookkeeper','Insurance Agent','Investment Advisor'],
  },
  {
    id: 'realestate', name: 'Real Estate', icon: 'home' as const,
    specialties: ['Real Estate Agent','Property Manager','Home Inspector','Appraiser','Relocation Specialist'],
  },
  {
    id: 'education', name: 'Education', icon: 'book-open' as const,
    specialties: ['Academic Tutor','Career Coach','University Consultant','Language Teacher','Test Prep Instructor','Special Education'],
  },
  {
    id: 'trades', name: 'Trades & Services', icon: 'tool' as const,
    specialties: ['Electrician','Plumber','General Contractor','Renovation','Mover','Handyman','HVAC Technician','Painter','Landscaper'],
  },
  {
    id: 'beauty', name: 'Beauty & Wellness', icon: 'scissors' as const,
    specialties: ['Hair Stylist (Afro/Ethnic)','Barber','Esthetician','Personal Trainer','Massage Therapist','Nail Technician','Makeup Artist'],
  },
  {
    id: 'food', name: 'Food & Catering', icon: 'coffee' as const,
    specialties: ['Restaurant','Caterer','Private Chef','Ethnic Grocery','Bakery','Food Truck','Meal Prep Service'],
  },
  {
    id: 'transport', name: 'Transportation', icon: 'truck' as const,
    specialties: ['Private Driver','Medical Transport','International Moving','Courier/Delivery','Airport Shuttle'],
  },
  {
    id: 'tech', name: 'Tech & Consulting', icon: 'monitor' as const,
    specialties: ['Web/Mobile Developer','Digital Marketing','Business Consultant','Translator/Interpreter','IT Support','Graphic Designer','Social Media Manager'],
  },
  {
    id: 'immigration', name: 'Immigration Services', icon: 'globe' as const,
    specialties: ['Settlement Worker','Cultural Mediator','Document Translation','Credential Evaluation','Employment Counselor','Housing Navigator'],
  },
  {
    id: 'childcare', name: 'Childcare & Family', icon: 'users' as const,
    specialties: ['Daycare Provider','Nanny','After-School Care','Tutoring','Family Counselor','Elder Care'],
  },
];

const STEPS = [
  { label: 'Cultural Identity', icon: 'globe' as const },
  { label: 'Your Business', icon: 'briefcase' as const },
  { label: 'Profession', icon: 'check-circle' as const },
];

function SearchableDropdown({
  options,
  selected,
  onSelect,
  isOpen,
  onToggleOpen,
  placeholder,
  searchPlaceholder,
}: {
  options: string[];
  selected: string | null;
  onSelect: (item: string) => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  placeholder: string;
  searchPlaceholder?: string;
}) {
  const [search, setSearch] = useState('');
  const filtered = search.trim()
    ? options.filter(o => o.toLowerCase().includes(search.trim().toLowerCase()))
    : options;

  return (
    <View>
      <Pressable
        style={[styles.dropdownTrigger, isOpen && styles.dropdownTriggerOpen]}
        onPress={onToggleOpen}
      >
        <Text style={selected ? styles.dropdownSelectedText : styles.dropdownPlaceholder} numberOfLines={1}>
          {selected || placeholder}
        </Text>
        <Feather name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#9CA3AF" />
      </Pressable>
      {isOpen && (
        <View style={styles.dropdownList}>
          <View style={styles.dropdownSearch}>
            <Feather name="search" size={15} color="#9CA3AF" />
            <TextInput
              style={styles.dropdownSearchInput}
              placeholder={searchPlaceholder || 'Search...'}
              placeholderTextColor="#9CA3AF"
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')} hitSlop={6}>
                <Feather name="x" size={14} color="#9CA3AF" />
              </Pressable>
            )}
          </View>
          {filtered.length === 0 ? (
            <View style={styles.dropdownEmpty}>
              <Text style={styles.dropdownEmptyText}>No results</Text>
            </View>
          ) : (
            <ScrollView style={{ maxHeight: 200 }} keyboardShouldPersistTaps="handled">
              {filtered.map(item => (
                <Pressable
                  key={item}
                  style={({ pressed }) => [
                    styles.dropdownItem,
                    pressed && { backgroundColor: '#F3F4F6' },
                    selected === item && { backgroundColor: Colors.primary + '08' },
                  ]}
                  onPress={() => { onSelect(item); onToggleOpen(); setSearch(''); }}
                >
                  <Text style={[styles.dropdownItemText, selected === item && { color: Colors.primary, fontFamily: 'Inter_500Medium' }]}>
                    {item}
                  </Text>
                  {selected === item && <Feather name="check" size={16} color={Colors.primary} />}
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
      )}
    </View>
  );
}

function MultiSelectDropdown({
  options, selected, onToggle, isOpen, onToggleOpen, placeholder, searchPlaceholder,
}: {
  options: string[];
  selected: string[];
  onToggle: (item: string) => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  placeholder: string;
  searchPlaceholder?: string;
}) {
  const [search, setSearch] = useState('');
  const filtered = search.trim()
    ? options.filter(o => o.toLowerCase().includes(search.trim().toLowerCase()))
    : options;

  return (
    <View>
      <Pressable style={[styles.dropdownTrigger, isOpen && styles.dropdownTriggerOpen]} onPress={onToggleOpen}>
        <Text style={selected.length > 0 ? styles.dropdownSelectedText : styles.dropdownPlaceholder} numberOfLines={1}>
          {selected.length > 0 ? `${selected.length} selected` : placeholder}
        </Text>
        <Feather name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#9CA3AF" />
      </Pressable>
      {selected.length > 0 && !isOpen && (
        <View style={styles.selectedTags}>
          {selected.map(item => (
            <View key={item} style={styles.selectedTag}>
              <Text style={styles.selectedTagText}>{item}</Text>
              <Pressable onPress={() => onToggle(item)} hitSlop={6}>
                <Feather name="x" size={13} color={Colors.primary} />
              </Pressable>
            </View>
          ))}
        </View>
      )}
      {isOpen && (
        <View style={styles.dropdownList}>
          <View style={styles.dropdownSearch}>
            <Feather name="search" size={15} color="#9CA3AF" />
            <TextInput
              style={styles.dropdownSearchInput}
              placeholder={searchPlaceholder || 'Search...'}
              placeholderTextColor="#9CA3AF"
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')} hitSlop={6}>
                <Feather name="x" size={14} color="#9CA3AF" />
              </Pressable>
            )}
          </View>
          <ScrollView style={{ maxHeight: 200 }} keyboardShouldPersistTaps="handled">
            {filtered.length === 0 ? (
              <View style={styles.dropdownEmpty}>
                <Text style={styles.dropdownEmptyText}>No results</Text>
              </View>
            ) : (
              filtered.map(item => {
                const isChecked = selected.includes(item);
                return (
                  <Pressable
                    key={item}
                    style={({ pressed }) => [styles.dropdownItem, pressed && { backgroundColor: '#F3F4F6' }]}
                    onPress={() => onToggle(item)}
                  >
                    <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                      {isChecked && <Feather name="check" size={13} color="#FFFFFF" />}
                    </View>
                    <Text style={[styles.dropdownItemText, isChecked && styles.dropdownItemTextChecked]}>{item}</Text>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

function DialectInput({
  dialects, onChange,
}: {
  dialects: string[];
  onChange: (dialects: string[]) => void;
}) {
  const [input, setInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const suggestions = input.length >= 2
    ? DIALECT_SUGGESTIONS.filter(d =>
        d.toLowerCase().includes(input.toLowerCase()) && !dialects.includes(d)
      ).slice(0, 5)
    : [];

  const addDialect = (d: string) => {
    if (d.trim() && !dialects.includes(d.trim())) {
      if (Platform.OS !== 'web') Haptics.selectionAsync();
      onChange([...dialects, d.trim()]);
    }
    setInput('');
    setShowSuggestions(false);
  };

  return (
    <View>
      {dialects.length > 0 && (
        <View style={styles.selectedTags}>
          {dialects.map(d => (
            <View key={d} style={styles.selectedTag}>
              <Text style={styles.selectedTagText}>{d}</Text>
              <Pressable onPress={() => onChange(dialects.filter(x => x !== d))} hitSlop={6}>
                <Feather name="x" size={13} color={Colors.primary} />
              </Pressable>
            </View>
          ))}
        </View>
      )}
      <View style={[styles.inputContainer, { marginTop: dialects.length > 0 ? 8 : 0 }]}>
        <Feather name="message-circle" size={16} color="#9CA3AF" />
        <TextInput
          style={styles.input}
          placeholder="Type a dialect and press Enter..."
          placeholderTextColor="#9CA3AF"
          value={input}
          onChangeText={t => { setInput(t); setShowSuggestions(t.length >= 2); }}
          onSubmitEditing={() => { if (input.trim()) addDialect(input); }}
          returnKeyType="done"
        />
        {input.trim().length > 0 && (
          <Pressable onPress={() => addDialect(input)} style={styles.addBtn}>
            <Feather name="plus" size={16} color="#FFF" />
          </Pressable>
        )}
      </View>
      {showSuggestions && suggestions.length > 0 && (
        <View style={styles.suggestionsBox}>
          {suggestions.map(s => (
            <Pressable
              key={s}
              style={({ pressed }) => [styles.suggestionItem, pressed && { backgroundColor: '#F3F4F6' }]}
              onPress={() => addDialect(s)}
            >
              <Text style={styles.suggestionText}>{s}</Text>
              <Feather name="plus" size={14} color={Colors.primary} />
            </Pressable>
          ))}
        </View>
      )}
      <Text style={styles.hintText}>No suggestion? Type freely and press Enter.</Text>
    </View>
  );
}

function ProgressBar({ step, totalSteps }: { step: number; totalSteps: number }) {
  return (
    <View style={styles.progressContainer}>
      {STEPS.map((s, i) => {
        const stepNum = i + 1;
        const isActive = stepNum === step;
        const isCompleted = stepNum < step;
        return (
          <React.Fragment key={s.label}>
            {i > 0 && (
              <View style={[styles.progressLine, isCompleted ? styles.progressLineActive : styles.progressLineInactive]} />
            )}
            <View style={styles.progressStep}>
              <View style={[
                styles.progressCircle,
                isActive && styles.progressCircleActive,
                isCompleted && styles.progressCircleCompleted,
              ]}>
                {isCompleted ? (
                  <Feather name="check" size={14} color="#FFF" />
                ) : (
                  <Feather name={s.icon} size={14} color={isActive ? '#FFF' : '#9CA3AF'} />
                )}
              </View>
              <Text style={[
                styles.progressLabel,
                (isActive || isCompleted) && { color: Colors.primary },
              ]} numberOfLines={1}>
                {s.label}
              </Text>
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );
}

export default function VendorSetupScreen() {
  const insets = useSafeAreaInsets();
  const { refreshUser } = useApp();
  const { showToast } = useToast();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const scrollRef = useRef<any>(null);

  const [step, setStep] = useState(1);
  const [businessName, setBusinessName] = useState('');
  const [description, setDescription] = useState('');
  const [aiDescLoading, setAiDescLoading] = useState(false);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [selectedDialects, setSelectedDialects] = useState<string[]>([]);
  const [countryOfOrigin, setCountryOfOrigin] = useState<string | null>(null);
  const [cityOfOrigin, setCityOfOrigin] = useState('');
  const [address, setAddress] = useState('');
  const [hideFullAddress, setHideFullAddress] = useState(false);
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [professionalOrder, setProfessionalOrder] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const [communities, setCommunities] = useState<Array<{ id: string; name: string; type: string; color: string; icon: string }>>([]);
  const [selectedCommunities, setSelectedCommunities] = useState<string[]>([]);
  const [primaryCommunity, setPrimaryCommunity] = useState<string | null>(null);
  const [expandedCommunityGroups, setExpandedCommunityGroups] = useState<string[]>([]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [expandedInterestGroups, setExpandedInterestGroups] = useState<string[]>([]);
  const [isLoadingCommunities, setIsLoadingCommunities] = useState(true);

  const [countryOpen, setCountryOpen] = useState(false);
  const [languagesOpen, setLanguagesOpen] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  useEffect(() => {
    const loadExistingProfile = async () => {
      try {
        const res = await apiRequest('GET', '/api/vendor/profile');
        const data = await res.json();
        if (data.profile) {
          const p = data.profile;
          setIsEditing(true);
          setBusinessName(p.businessName || '');
          setSelectedServices(p.services || []);
          setSelectedLanguages(p.languages || []);
          setSelectedDialects(p.dialects || []);
          setCountryOfOrigin(p.countryOfOrigin || null);
          setCityOfOrigin(p.cityOfOrigin || '');
          setAddress(p.locationAddress || '');
          setHideFullAddress(p.hideFullAddress || false);
          setPhone(p.phone || '');
          setWhatsapp(p.whatsapp || '');
          setPhotoUrl(p.photoUrl || null);
          setVideoUrl(p.videoUrl || null);
          setDescription(p.description || '');
          setProfessionalOrder(p.professionalOrder || '');
          setLicenseNumber(p.licenseNumber || '');
        }
      } catch {}

      try {
        const userRes = await apiRequest('GET', '/api/auth/me');
        const userData = await userRes.json();
        if (userData.user) {
          if (userData.user.interests?.length > 0) setSelectedInterests(userData.user.interests);
          if (userData.user.communities?.length > 0) {
            setSelectedCommunities(userData.user.communities.map((c: any) => c.id));
            const primary = userData.user.communities.find((c: any) => c.isPrimary);
            if (primary) setPrimaryCommunity(primary.id);
          }
        }
      } catch {}

      setProfileLoaded(true);
    };

    const loadCommunities = async () => {
      try {
        const res = await apiRequest('GET', '/api/communities');
        const data = await res.json();
        setCommunities(data.communities || []);
      } catch {}
      setIsLoadingCommunities(false);
    };

    loadExistingProfile();
    loadCommunities();
  }, []);

  const handleAiDescription = async () => {
    setAiDescLoading(true);
    try {
      const formContext = [
        businessName ? `Business name: ${businessName}` : '',
        selectedServices.length > 0 ? `Professional categories: ${selectedServices.join(', ')}` : '',
        selectedLanguages.length > 0 ? `Languages: ${selectedLanguages.join(', ')}` : '',
        countryOfOrigin ? `Country of origin: ${countryOfOrigin}` : '',
        description ? `Current description: ${description}` : '',
      ].filter(Boolean).join('\n');

      const res = await apiRequest('POST', '/api/ai/vendor-copilot', {
        action: 'improve_description',
        context: formContext || 'None provided',
      });
      const data = await res.json();
      if (data.result?.description) {
        setDescription(data.result.description);
      }
    } catch {}
    finally { setAiDescLoading(false); }
  };

  const closeAllDropdowns = () => {
    setCountryOpen(false);
    setLanguagesOpen(false);
  };

  const toggleService = (service: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSelectedServices(prev =>
      prev.includes(service) ? prev.filter(s => s !== service) : [...prev, service]
    );
  };

  const toggleLanguage = (lang: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSelectedLanguages(prev =>
      prev.includes(lang) ? prev.filter(l => l !== lang) : [...prev, lang]
    );
  };

  const goNext = () => {
    if (step === 1) {
      if (!countryOfOrigin) { showToast('Select your country of origin', 'error'); return; }
      if (selectedLanguages.length === 0) { showToast('Select at least one language', 'error'); return; }
    }
    if (step === 2) {
      if (!businessName.trim()) { showToast('Business name is required', 'error'); return; }
      if (!phone.trim()) { showToast('Phone number is required', 'error'); return; }
    }
    setStep(step + 1);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const goBack = () => {
    if (step > 1) {
      setStep(step - 1);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }
  };

  const toggleCommunity = (id: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSelectedCommunities(prev => {
      if (prev.includes(id)) {
        if (primaryCommunity === id) setPrimaryCommunity(null);
        return prev.filter(c => c !== id);
      }
      if (prev.length >= 10) return prev;
      if (prev.length === 0) setPrimaryCommunity(id);
      return [...prev, id];
    });
  };

  const toggleCommunityGroup = (type: string) => {
    setExpandedCommunityGroups(prev =>
      prev.includes(type) ? prev.filter(g => g !== type) : [...prev, type]
    );
  };

  const toggleInterest = (interest: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSelectedInterests(prev =>
      prev.includes(interest) ? prev.filter(i => i !== interest) : [...prev, interest]
    );
  };

  const toggleInterestGroup = (label: string) => {
    setExpandedInterestGroups(prev =>
      prev.includes(label) ? prev.filter(g => g !== label) : [...prev, label]
    );
  };

  const pickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { showToast('Permission needed', 'error'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      setIsUploadingPhoto(true);
      try {
        const res = await apiUpload('/api/upload', { uri: result.assets[0].uri, name: 'photo.jpg', type: 'image/jpeg' });
        const data = await res.json();
        setPhotoUrl(data.url);
        showToast('Photo uploaded', 'success');
      } catch { showToast('Failed to upload photo', 'error'); }
      finally { setIsUploadingPhoto(false); }
    }
  };

  const pickVideo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { showToast('Permission needed', 'error'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsEditing: true, videoMaxDuration: 60, quality: 0.7 });
    if (!result.canceled && result.assets[0]) {
      setIsUploadingVideo(true);
      try {
        const res = await apiUpload('/api/upload', { uri: result.assets[0].uri, name: 'video.mp4', type: 'video/mp4' });
        const data = await res.json();
        setVideoUrl(data.url);
        showToast('Video uploaded', 'success');
      } catch { showToast('Failed to upload video', 'error'); }
      finally { setIsUploadingVideo(false); }
    }
  };

  const handleSubmit = async () => {
    if (selectedServices.length === 0) { showToast('Select at least one specialty', 'error'); return; }
    setIsSubmitting(true);
    try {
      const profileData = {
        businessName: businessName.trim(),
        description: description.trim() || null,
        services: selectedServices,
        languages: selectedLanguages,
        dialects: selectedDialects.length > 0 ? selectedDialects : null,
        countryOfOrigin,
        cityOfOrigin: cityOfOrigin.trim() || null,
        locationAddress: address.trim(),
        hideFullAddress,
        phone: phone.trim(),
        whatsapp: whatsapp.trim(),
        photoUrl,
        videoUrl,
        professionalOrder: professionalOrder.trim() || null,
        licenseNumber: licenseNumber.trim() || null,
      };
      await apiRequest(isEditing ? 'PUT' : 'POST', '/api/vendor/profile', profileData);

      const effectivePrimary = primaryCommunity && selectedCommunities.includes(primaryCommunity)
        ? primaryCommunity
        : selectedCommunities[0] || null;
      await apiRequest('PUT', '/api/user/profile', {
        name: businessName.trim(),
        countryOfOrigin: countryOfOrigin || undefined,
        cityOfOrigin: cityOfOrigin.trim() || null,
        languages: selectedLanguages,
        dialects: selectedDialects,
        interests: selectedInterests,
        communityIds: selectedCommunities,
        primaryCommunityId: effectivePrimary,
      });

      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await refreshUser();
      showToast(isEditing ? 'Profile updated!' : 'Profile created!', 'success');
      router.replace('/(tabs)');
    } catch { showToast('Failed to save profile', 'error'); }
    finally { setIsSubmitting(false); }
  };

  return (
    <View style={[styles.container, { backgroundColor: '#F9FAFB' }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8 }]}>
        <Pressable style={styles.backButton} onPress={() => step > 1 ? goBack() : router.back()}>
          <Feather name="arrow-left" size={24} color="#111827" />
        </Pressable>
        <Text style={styles.headerTitle}>{isEditing ? 'Update Your Business' : 'Set Up Your Business'}</Text>
        <Pressable onPress={() => router.replace('/(tabs)')}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <ProgressBar step={step} totalSteps={3} />

      <KeyboardAwareScrollViewCompat
        ref={scrollRef as any}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        bottomOffset={20}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 && (
          <View>
            <View style={styles.stepBanner}>
              <Feather name="globe" size={16} color={Colors.primary} />
              <Text style={styles.stepBannerText}>
                This information helps match you with clients from your communities.
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Country of origin <Text style={styles.required}>*</Text></Text>
              <Text style={styles.fieldHint}>Your birth country or primary country of origin</Text>
              <SearchableDropdown
                options={COUNTRIES}
                selected={countryOfOrigin}
                onSelect={(c) => {
                  setCountryOfOrigin(c);
                  const suggestedLangs = getLanguagesForCountry(c);
                  if (suggestedLangs.length > 0) {
                    setSelectedLanguages(prev => {
                      const merged = new Set([...prev, ...suggestedLangs.filter(l => LANGUAGE_OPTIONS.includes(l))]);
                      return Array.from(merged);
                    });
                  }
                  const suggestedDialects = getDialectsForCountry(c);
                  if (suggestedDialects.length > 0) {
                    setSelectedDialects(prev => {
                      const merged = new Set([...prev, ...suggestedDialects]);
                      return Array.from(merged);
                    });
                  }
                }}
                isOpen={countryOpen}
                onToggleOpen={() => { setCountryOpen(!countryOpen); if (!countryOpen) setLanguagesOpen(false); }}
                placeholder="Select your country..."
                searchPlaceholder="Search countries..."
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>City / Region of origin</Text>
              <Text style={styles.fieldHint}>Helps refine community matching</Text>
              <View style={styles.inputContainer}>
                <Feather name="map-pin" size={16} color="#9CA3AF" />
                <TextInput
                  style={styles.input}
                  placeholder="e.g., Casablanca, Lagos, Port-au-Prince..."
                  placeholderTextColor="#9CA3AF"
                  value={cityOfOrigin}
                  onChangeText={setCityOfOrigin}
                />
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Languages you speak <Text style={styles.required}>*</Text></Text>
              <MultiSelectDropdown
                options={LANGUAGE_OPTIONS}
                selected={selectedLanguages}
                onToggle={toggleLanguage}
                isOpen={languagesOpen}
                onToggleOpen={() => { setLanguagesOpen(!languagesOpen); if (!languagesOpen) setCountryOpen(false); }}
                placeholder="Select languages..."
                searchPlaceholder="Type to find a language..."
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Dialects you speak</Text>
              <Text style={styles.fieldHint}>Specific dialects help clients find the right match</Text>
              <DialectInput
                dialects={selectedDialects}
                onChange={setSelectedDialects}
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Your Communities</Text>
              <Text style={styles.fieldHint}>Select the communities you identify with (max 10)</Text>
              {selectedCommunities.length > 0 && (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <Text style={{ fontSize: 13, fontFamily: 'Inter_500Medium', color: '#6B7280' }}>{selectedCommunities.length} selected</Text>
                  <Pressable onPress={() => { setSelectedCommunities([]); setPrimaryCommunity(null); }}>
                    <Text style={{ fontSize: 13, fontFamily: 'Inter_500Medium', color: Colors.primary }}>Clear</Text>
                  </Pressable>
                </View>
              )}
              {isLoadingCommunities ? (
                <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 12 }} />
              ) : (
                COMMUNITY_GROUPS.map(group => {
                  const groupCommunities = communities.filter(c => c.type === group.type);
                  if (groupCommunities.length === 0) return null;
                  const isExpanded = expandedCommunityGroups.includes(group.type);
                  const selectedInGroup = groupCommunities.filter(c => selectedCommunities.includes(c.id)).length;
                  return (
                    <View key={group.type} style={{ marginBottom: 6 }}>
                      <Pressable
                        style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 8 }}
                        onPress={() => toggleCommunityGroup(group.type)}
                      >
                        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: group.color }} />
                        <Text style={{ flex: 1, fontSize: 14, fontFamily: 'Inter_600SemiBold', color: '#374151' }}>{group.label}</Text>
                        {selectedInGroup > 0 && (
                          <View style={{ backgroundColor: group.color + '18', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }}>
                            <Text style={{ fontSize: 12, fontFamily: 'Inter_600SemiBold', color: group.color }}>{selectedInGroup}</Text>
                          </View>
                        )}
                        <Feather name={isExpanded ? 'chevron-up' : 'chevron-down'} size={16} color="#9CA3AF" />
                      </Pressable>
                      {isExpanded && (
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 8 }}>
                          {groupCommunities.map(c => {
                            const isSelected = selectedCommunities.includes(c.id);
                            return (
                              <Pressable
                                key={c.id}
                                style={{
                                  paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
                                  borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
                                  borderColor: isSelected ? group.color + '40' : '#E5E7EB',
                                  backgroundColor: isSelected ? group.color + '12' : '#FFFFFF',
                                }}
                                onPress={() => toggleCommunity(c.id)}
                              >
                                <Text style={{
                                  fontSize: 13,
                                  fontFamily: isSelected ? 'Inter_600SemiBold' : 'Inter_400Regular',
                                  color: isSelected ? group.color : '#6B7280',
                                }}>{c.name}</Text>
                                {isSelected && <Feather name="check" size={12} color={group.color} />}
                              </Pressable>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  );
                })
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Service Interests</Text>
              <Text style={styles.fieldHint}>What services are you looking for personally?</Text>
              {INTEREST_GROUPS.map(group => {
                const isExpanded = expandedInterestGroups.includes(group.label);
                const selectedInGroup = group.items.filter(i => selectedInterests.includes(i)).length;
                return (
                  <View key={group.label} style={{ marginBottom: 6 }}>
                    <Pressable
                      style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 8 }}
                      onPress={() => toggleInterestGroup(group.label)}
                    >
                      <Text style={{ flex: 1, fontSize: 14, fontFamily: 'Inter_600SemiBold', color: '#374151' }}>{group.label}</Text>
                      {selectedInGroup > 0 && (
                        <View style={{ backgroundColor: Colors.primary + '18', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }}>
                          <Text style={{ fontSize: 12, fontFamily: 'Inter_600SemiBold', color: Colors.primary }}>{selectedInGroup}</Text>
                        </View>
                      )}
                      <Feather name={isExpanded ? 'chevron-up' : 'chevron-down'} size={16} color="#9CA3AF" />
                    </Pressable>
                    {isExpanded && (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 8 }}>
                        {group.items.map(item => {
                          const isSelected = selectedInterests.includes(item);
                          return (
                            <Pressable
                              key={item}
                              style={{
                                paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
                                borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
                                borderColor: isSelected ? Colors.primary + '40' : '#E5E7EB',
                                backgroundColor: isSelected ? Colors.primary + '12' : '#FFFFFF',
                              }}
                              onPress={() => toggleInterest(item)}
                            >
                              <Text style={{
                                fontSize: 13,
                                fontFamily: isSelected ? 'Inter_600SemiBold' : 'Inter_400Regular',
                                color: isSelected ? Colors.primary : '#6B7280',
                              }}>{item}</Text>
                              {isSelected && <Feather name="check" size={12} color={Colors.primary} />}
                            </Pressable>
                          );
                        })}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {step === 2 && (
          <View>
            <View style={styles.stepBanner}>
              <Feather name="briefcase" size={16} color={Colors.primary} />
              <Text style={styles.stepBannerText}>
                This information appears on your public profile so clients can find and contact you.
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Business name <Text style={styles.required}>*</Text></Text>
              <Text style={styles.fieldHint}>Your practice name, shop name, or full name</Text>
              <View style={styles.inputContainer}>
                <Feather name="tag" size={16} color="#9CA3AF" />
                <TextInput
                  style={styles.input}
                  placeholder="e.g., Diallo Law Office, Afro Coiffure..."
                  placeholderTextColor="#9CA3AF"
                  value={businessName}
                  onChangeText={setBusinessName}
                />
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Phone number <Text style={styles.required}>*</Text></Text>
              <View style={styles.inputContainer}>
                <Feather name="phone" size={16} color="#9CA3AF" />
                <TextInput
                  style={styles.input}
                  placeholder="+1 (555) 123-4567"
                  placeholderTextColor="#9CA3AF"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>WhatsApp number</Text>
              <View style={styles.inputContainer}>
                <MaterialCommunityIcons name="whatsapp" size={16} color="#9CA3AF" />
                <TextInput
                  style={styles.input}
                  placeholder="WhatsApp number (optional)"
                  placeholderTextColor="#9CA3AF"
                  value={whatsapp}
                  onChangeText={setWhatsapp}
                  keyboardType="phone-pad"
                />
              </View>
            </View>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>Business address</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Address</Text>
              <View style={styles.inputContainer}>
                <Feather name="map-pin" size={16} color="#9CA3AF" />
                <TextInput
                  style={styles.input}
                  placeholder="Your business address"
                  placeholderTextColor="#9CA3AF"
                  value={address}
                  onChangeText={setAddress}
                />
              </View>
            </View>

            <Pressable
              style={[styles.toggleRow, { borderColor: hideFullAddress ? Colors.primary + '30' : '#E5E7EB' }]}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.selectionAsync();
                setHideFullAddress(!hideFullAddress);
              }}
            >
              <View style={styles.toggleContent}>
                <Text style={styles.toggleLabel}>Hide my full address</Text>
                <Text style={styles.toggleHint}>Only your city will be shown publicly — ideal for home-based or remote work</Text>
              </View>
              <View style={[styles.toggleTrack, hideFullAddress && styles.toggleTrackActive]}>
                <View style={[styles.toggleThumb, hideFullAddress && styles.toggleThumbActive]} />
              </View>
            </Pressable>
          </View>
        )}

        {step === 3 && (
          <View>
            <View style={styles.stepBanner}>
              <Feather name="check-circle" size={16} color={Colors.primary} />
              <Text style={styles.stepBannerText}>
                Select your profession to appear in the right search results.
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Professional category <Text style={styles.required}>*</Text></Text>
              <Text style={styles.fieldHint}>Tap a category to see specialties, then select yours</Text>

              {PROFESSION_CATEGORIES.map(cat => {
                const isExpanded = expandedCategory === cat.id;
                const hasSelected = cat.specialties.some(s => selectedServices.includes(s));
                return (
                  <View key={cat.id} style={{ marginBottom: 8 }}>
                    <Pressable
                      style={[
                        styles.categoryHeader,
                        isExpanded && styles.categoryHeaderActive,
                        hasSelected && !isExpanded && styles.categoryHeaderHasSelected,
                      ]}
                      onPress={() => setExpandedCategory(isExpanded ? null : cat.id)}
                    >
                      <Feather name={cat.icon} size={18} color={isExpanded ? Colors.primary : hasSelected ? Colors.primary : '#6B7280'} />
                      <Text style={[styles.categoryName, (isExpanded || hasSelected) && { color: Colors.primary }]}>{cat.name}</Text>
                      {hasSelected && (
                        <View style={styles.categoryCountBadge}>
                          <Text style={styles.categoryCountText}>
                            {cat.specialties.filter(s => selectedServices.includes(s)).length}
                          </Text>
                        </View>
                      )}
                      <Feather name={isExpanded ? 'chevron-up' : 'chevron-down'} size={18} color="#9CA3AF" />
                    </Pressable>

                    {isExpanded && (
                      <View style={styles.specialtyGrid}>
                        {cat.specialties.map(spec => {
                          const isSelected = selectedServices.includes(spec);
                          return (
                            <Pressable
                              key={spec}
                              style={[styles.specialtyChip, isSelected && styles.specialtyChipActive]}
                              onPress={() => toggleService(spec)}
                            >
                              {isSelected && <Feather name="check" size={13} color="#FFF" style={{ marginRight: 4 }} />}
                              <Text style={[styles.specialtyText, isSelected && styles.specialtyTextActive]} numberOfLines={1}>{spec}</Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    )}
                  </View>
                );
              })}

              {selectedServices.length > 0 && (
                <View style={styles.selectedServicesBox}>
                  <Text style={styles.selectedServicesTitle}>Selected ({selectedServices.length})</Text>
                  <View style={styles.selectedTags}>
                    {selectedServices.map(s => (
                      <View key={s} style={styles.selectedTag}>
                        <Text style={styles.selectedTagText}>{s}</Text>
                        <Pressable onPress={() => toggleService(s)} hitSlop={6}>
                          <Feather name="x" size={13} color={Colors.primary} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>Business description</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Describe your business</Text>
              <Text style={styles.fieldHint}>Tell clients what you do, your experience, and what makes you unique</Text>

              <Pressable
                onPress={handleAiDescription}
                disabled={aiDescLoading}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: '#FFF5F1',
                  borderWidth: 1,
                  borderColor: Colors.primary + '30',
                  borderRadius: 12,
                  padding: 14,
                  marginBottom: 10,
                }}
              >
                <View style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: Colors.primary + '18',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  {aiDescLoading ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  ) : (
                    <Feather name="zap" size={18} color={Colors.primary} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontFamily: 'Inter_600SemiBold', color: '#1F2937' }}>
                    {aiDescLoading ? 'Writing your description...' : 'Write with AI'}
                  </Text>
                  <Text style={{ fontSize: 11, fontFamily: 'Inter_400Regular', color: '#6B7280', marginTop: 1 }}>
                    Generate a professional description based on your profile
                  </Text>
                </View>
                <Feather name="chevron-right" size={16} color={Colors.primary} />
              </Pressable>

              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: '#E5E7EB',
                  borderRadius: 12,
                  backgroundColor: '#FFFFFF',
                  color: '#1F2937',
                  padding: 14,
                  fontSize: 14,
                  fontFamily: 'Inter_400Regular',
                  minHeight: 100,
                  textAlignVertical: 'top',
                }}
                value={description}
                onChangeText={setDescription}
                placeholder="e.g., I'm a licensed immigration attorney with 10 years of experience helping families navigate the visa process..."
                placeholderTextColor="#9CA3AF"
                multiline
                maxLength={500}
              />
              <Text style={{ fontSize: 11, fontFamily: 'Inter_400Regular', color: '#9CA3AF', marginTop: 4, textAlign: 'right' }}>
                {description.length}/500
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Media</Text>
              <View style={styles.mediaRow}>
                <View style={styles.mediaItem}>
                  <Pressable style={styles.mediaUploadBox} onPress={pickPhoto} disabled={isUploadingPhoto}>
                    {isUploadingPhoto ? (
                      <ActivityIndicator color={Colors.primary} />
                    ) : photoUrl ? (
                      <Image source={{ uri: photoUrl }} style={styles.mediaPreview} contentFit="cover" />
                    ) : (
                      <>
                        <Feather name="camera" size={22} color="#9CA3AF" />
                        <Text style={styles.mediaUploadText}>Photo</Text>
                      </>
                    )}
                  </Pressable>
                </View>
                <View style={styles.mediaItem}>
                  <Pressable style={styles.mediaUploadBox} onPress={pickVideo} disabled={isUploadingVideo}>
                    {isUploadingVideo ? (
                      <ActivityIndicator color={Colors.primary} />
                    ) : videoUrl ? (
                      <View style={styles.videoPreview}>
                        <Feather name="play-circle" size={28} color={Colors.primary} />
                        <Text style={styles.videoUploadedText}>Uploaded</Text>
                      </View>
                    ) : (
                      <>
                        <Feather name="video" size={22} color="#9CA3AF" />
                        <Text style={styles.mediaUploadText}>Video</Text>
                        <Text style={styles.mediaHintText}>60s max</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              </View>
            </View>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>Credentials (optional)</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Professional order / association</Text>
              <Text style={styles.fieldHint}>e.g., State Bar, Medical Board, CPA</Text>
              <View style={styles.inputContainer}>
                <Feather name="shield" size={16} color="#9CA3AF" />
                <TextInput
                  style={styles.input}
                  placeholder="If applicable..."
                  placeholderTextColor="#9CA3AF"
                  value={professionalOrder}
                  onChangeText={setProfessionalOrder}
                />
              </View>
              {professionalOrder.trim().length > 0 && (
                <View style={styles.verifiedHint}>
                  <Feather name="check-circle" size={13} color={Colors.success} />
                  <Text style={[styles.hintText, { color: Colors.success, marginTop: 0 }]}>Verified badge will appear on your profile</Text>
                </View>
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>License / Member number</Text>
              <View style={styles.inputContainer}>
                <Feather name="hash" size={16} color="#9CA3AF" />
                <TextInput
                  style={styles.input}
                  placeholder="e.g., BQ-2019-12345"
                  placeholderTextColor="#9CA3AF"
                  value={licenseNumber}
                  onChangeText={setLicenseNumber}
                />
              </View>
            </View>
          </View>
        )}

        <View style={styles.navRow}>
          {step > 1 && (
            <Pressable style={styles.prevBtn} onPress={goBack}>
              <Feather name="arrow-left" size={18} color="#374151" />
              <Text style={styles.prevBtnText}>Back</Text>
            </Pressable>
          )}
          <View style={{ flex: 1 }} />
          {step < 3 ? (
            <Pressable style={styles.nextBtn} onPress={goNext}>
              <Text style={styles.nextBtnText}>Continue</Text>
              <Feather name="arrow-right" size={18} color="#FFF" />
            </Pressable>
          ) : (
            <Pressable
              style={[styles.submitButton, isSubmitting && styles.submitDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.submitText}>{isEditing ? 'Save' : 'Save'}</Text>
              )}
            </Pressable>
          )}
        </View>

        <View style={{ height: 40 }} />
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold', color: '#111827' },
  skipText: { fontSize: 14, fontFamily: 'Inter_500Medium', color: Colors.primary },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 16 },

  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  progressStep: { alignItems: 'center', width: 90 },
  progressCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  progressCircleActive: {
    backgroundColor: Colors.primary,
  },
  progressCircleCompleted: {
    backgroundColor: Colors.primary,
  },
  progressLabel: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: '#9CA3AF',
    textAlign: 'center',
  },
  progressLine: {
    flex: 1,
    height: 2,
    marginHorizontal: 4,
    marginBottom: 18,
  },
  progressLineActive: { backgroundColor: Colors.primary },
  progressLineInactive: { backgroundColor: '#E5E7EB' },

  stepBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.primary + '08',
    borderRadius: 12,
    padding: 12,
    gap: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.primary + '15',
  },
  stepBannerText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.primary,
    lineHeight: 18,
  },

  section: { marginBottom: 20 },
  label: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: '#111827', marginBottom: 4 },
  required: { color: '#EF4444', fontSize: 14 },
  fieldHint: { fontSize: 12, fontFamily: 'Inter_400Regular', color: '#9CA3AF', marginBottom: 8 },
  hintText: { fontSize: 12, fontFamily: 'Inter_400Regular', color: '#9CA3AF', marginTop: 6 },

  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  input: { flex: 1, fontSize: 14, fontFamily: 'Inter_400Regular', color: '#111827' },

  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    height: 46,
  },
  dropdownTriggerOpen: {
    borderColor: Colors.primary,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  dropdownPlaceholder: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
  },
  dropdownSelectedText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  selectedTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  selectedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary + '10',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.primary + '20',
  },
  selectedTagText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  dropdownList: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderColor: Colors.primary,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  dropdownSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#111827',
    paddingVertical: 0,
  },
  dropdownEmpty: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  dropdownEmptyText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F3F4F6',
  },
  dropdownItemText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#374151',
  },
  dropdownItemTextChecked: {
    fontFamily: 'Inter_500Medium',
    color: '#111827',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },

  addBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionsBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    marginTop: 4,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F3F4F6',
  },
  suggestionText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#374151',
  },

  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E5E7EB' },
  dividerText: { fontSize: 12, fontFamily: 'Inter_500Medium', color: '#9CA3AF' },

  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 14,
    gap: 12,
    marginBottom: 20,
  },
  toggleContent: { flex: 1 },
  toggleLabel: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: '#111827', marginBottom: 2 },
  toggleHint: { fontSize: 12, fontFamily: 'Inter_400Regular', color: '#9CA3AF', lineHeight: 16 },
  toggleTrack: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#D1D5DB',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleTrackActive: { backgroundColor: Colors.primary },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  toggleThumbActive: {
    transform: [{ translateX: 20 }],
  },

  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  categoryHeaderActive: {
    backgroundColor: Colors.primary + '06',
    borderColor: Colors.primary,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  categoryHeaderHasSelected: {
    borderColor: Colors.primary + '40',
  },
  categoryName: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: '#374151',
  },
  categoryCountBadge: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  categoryCountText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
  specialtyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderColor: Colors.primary,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    padding: 12,
  },
  specialtyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  specialtyChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  specialtyText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: '#374151',
  },
  specialtyTextActive: {
    color: '#FFFFFF',
  },
  selectedServicesBox: {
    marginTop: 12,
    backgroundColor: Colors.primary + '06',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.primary + '15',
  },
  selectedServicesTitle: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
    marginBottom: 8,
  },

  verifiedHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },

  mediaRow: { flexDirection: 'row', gap: 12 },
  mediaItem: { flex: 1 },
  mediaUploadBox: {
    height: 110,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    overflow: 'hidden',
  },
  mediaPreview: { width: '100%', height: '100%', borderRadius: 10 },
  mediaUploadText: { fontSize: 12, fontFamily: 'Inter_500Medium', color: '#9CA3AF' },
  mediaHintText: { fontSize: 10, fontFamily: 'Inter_400Regular', color: '#D1D5DB' },
  videoPreview: { alignItems: 'center', justifyContent: 'center', gap: 4 },
  videoUploadedText: { fontSize: 11, fontFamily: 'Inter_500Medium', color: Colors.primary },

  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 16,
    gap: 12,
  },
  prevBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  prevBtnText: { fontSize: 14, fontFamily: 'Inter_500Medium', color: '#374151' },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  nextBtnText: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: '#FFF' },
  submitButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingHorizontal: 28,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitDisabled: { opacity: 0.6 },
  submitText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#FFFFFF' },
});
