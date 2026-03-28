import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Dimensions,
  Platform,
  ActivityIndicator,
  Animated as RNAnimated,
  Modal,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { apiRequest } from '@/lib/query-client';
import { useApp } from '@/lib/store';
import { useToast } from '@/components/Toast';
import Colors from '@/constants/colors';
import { COMMUNITY_GROUPS, COMMON_LANGUAGES, SERVICE_CATEGORIES } from '@/lib/data';

const { width } = Dimensions.get('window');
const TOTAL_STEPS = 4;

interface CommunityItem {
  id: string;
  name: string;
  type: string;
  color: string;
  icon: string;
}

const COUNTRIES = [
  'Afghanistan', 'Algeria', 'Bangladesh', 'Brazil', 'Cameroon', 'Chile',
  'China', 'Colombia', 'Cuba', 'Dominican Republic', 'DR Congo', 'Ecuador',
  'El Salvador', 'Eritrea', 'Ethiopia', 'Ghana', 'Guatemala', 'Haiti',
  'Honduras', 'India', 'Iran', 'Iraq', 'Jamaica', 'Japan', 'Kenya',
  'Lebanon', 'Mexico', 'Morocco', 'Myanmar', 'Nepal', 'Nigeria',
  'Pakistan', 'Palestine', 'Peru', 'Philippines', 'Poland', 'Romania',
  'Senegal', 'Somalia', 'South Korea', 'Sri Lanka', 'Syria', 'Thailand',
  'Trinidad & Tobago', 'Turkey', 'Ukraine', 'Venezuela', 'Vietnam',
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { refreshUser } = useApp();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [countryOfOrigin, setCountryOfOrigin] = useState('');
  const [countrySearch, setCountrySearch] = useState('');
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [selectedCommunities, setSelectedCommunities] = useState<string[]>([]);
  const [primaryCommunity, setPrimaryCommunity] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [languageSearch, setLanguageSearch] = useState('');
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [userType, setUserType] = useState<'seeker' | 'vendor' | null>(null);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingCommunities, setIsLoadingCommunities] = useState(true);

  const fadeAnim = useRef(new RNAnimated.Value(1)).current;
  const slideAnim = useRef(new RNAnimated.Value(0)).current;

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  useEffect(() => {
    fetchCommunities();
  }, []);

  const fetchCommunities = async () => {
    try {
      const res = await apiRequest('GET', '/api/communities');
      const data = await res.json();
      setCommunities(data.communities);
    } catch (err) {
      console.error('Failed to fetch communities:', err);
    } finally {
      setIsLoadingCommunities(false);
    }
  };

  const animateToStep = (nextStep: number) => {
    RNAnimated.parallel([
      RNAnimated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
      RNAnimated.timing(slideAnim, { toValue: -20, duration: 150, useNativeDriver: true }),
    ]).start(() => {
      setStep(nextStep);
      slideAnim.setValue(20);
      RNAnimated.parallel([
        RNAnimated.timing(fadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
        RNAnimated.timing(slideAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start();
    });
  };

  const toggleGroup = (type: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setExpandedGroups(prev =>
      prev.includes(type) ? prev.filter(g => g !== type) : [...prev, type]
    );
  };

  const toggleCommunity = (id: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSelectedCommunities(prev => {
      if (prev.includes(id)) {
        const remaining = prev.filter(c => c !== id);
        if (primaryCommunity === id) {
          setPrimaryCommunity(remaining.length > 0 ? remaining[0] : null);
        }
        return remaining;
      }
      if (prev.length >= 10) return prev;
      if (prev.length === 0) setPrimaryCommunity(id);
      return [...prev, id];
    });
  };

  const toggleLanguage = (lang: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSelectedLanguages(prev =>
      prev.includes(lang) ? prev.filter(l => l !== lang) : [...prev, lang]
    );
  };

  const toggleInterest = (catName: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSelectedInterests(prev =>
      prev.includes(catName) ? prev.filter(i => i !== catName) : [...prev, catName]
    );
  };

  const handleStep1Next = async () => {
    if (!countryOfOrigin) return;
    setIsSubmitting(true);
    try {
      await apiRequest('PUT', '/api/user/profile', { countryOfOrigin });
      animateToStep(2);
    } catch {
      showToast('Failed to save', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStep2Next = async () => {
    if (selectedCommunities.length === 0) return;
    setIsSubmitting(true);
    try {
      await apiRequest('POST', '/api/user/communities', {
        communityIds: selectedCommunities,
        primaryId: primaryCommunity,
      });
      animateToStep(3);
    } catch {
      showToast('Failed to save communities', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStep3Next = async () => {
    if (selectedLanguages.length === 0) return;
    setIsSubmitting(true);
    try {
      await apiRequest('PUT', '/api/user/profile', { languages: selectedLanguages });
      animateToStep(4);
    } catch {
      showToast('Failed to save languages', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplete = async () => {
    if (!userType) return;
    setIsSubmitting(true);
    try {
      await apiRequest('PUT', '/api/user/profile', { interests: selectedInterests });
      await apiRequest('PUT', '/api/user/type', { type: userType });
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await refreshUser();
      showToast('Welcome to VillaGo!', 'success');
      if (userType === 'vendor') {
        router.replace('/vendor/setup');
      } else {
        router.replace('/(tabs)');
      }
    } catch {
      showToast('Something went wrong', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredCountries = COUNTRIES.filter(c =>
    c.toLowerCase().includes(countrySearch.toLowerCase())
  );
  const filteredLanguages = COMMON_LANGUAGES.filter(l =>
    l.toLowerCase().includes(languageSearch.toLowerCase())
  );
  const interestCategories = SERVICE_CATEGORIES.filter(c => c.name !== 'More');

  const renderProgress = () => (
    <View style={styles.progressRow}>
      {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.progressSegment,
            i < step ? styles.progressFilled : styles.progressEmpty,
          ]}
        />
      ))}
    </View>
  );

  const renderStepNumber = () => (
    <Text style={styles.stepLabel}>Step {step} of {TOTAL_STEPS}</Text>
  );

  const renderCTA = (onPress: () => void, disabled: boolean, label: string) => (
    <View style={[styles.ctaContainer, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 20) }]}>
      <Pressable
        style={({ pressed }) => [
          styles.ctaButton,
          disabled && styles.ctaDisabled,
          pressed && !disabled && { opacity: 0.92 },
        ]}
        onPress={onPress}
        disabled={disabled || isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={[styles.ctaText, disabled && { opacity: 0.6 }]}>{label}</Text>
        )}
      </Pressable>
    </View>
  );

  const renderPickerModal = (
    visible: boolean,
    onClose: () => void,
    search: string,
    onSearch: (s: string) => void,
    items: string[],
    selected: string | string[],
    onSelect: (item: string) => void,
    multiSelect: boolean,
    placeholder: string,
  ) => (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <Pressable style={styles.modalBackdrop} onPress={onClose} />
        <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.modalHandle} />
          <View style={styles.modalSearchBar}>
            <Feather name="search" size={18} color="#9CA3AF" />
            <TextInput
              style={styles.modalSearchInput}
              placeholder={placeholder}
              placeholderTextColor="#9CA3AF"
              value={search}
              onChangeText={onSearch}
              autoFocus
            />
            {search.length > 0 && (
              <Pressable onPress={() => onSearch('')}>
                <Feather name="x" size={18} color="#9CA3AF" />
              </Pressable>
            )}
          </View>
          <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
            {items.map(item => {
              const isSelected = multiSelect
                ? (selected as string[]).includes(item)
                : selected === item;
              return (
                <Pressable
                  key={item}
                  style={[styles.modalItem, isSelected && styles.modalItemSelected]}
                  onPress={() => {
                    onSelect(item);
                    if (!multiSelect) onClose();
                  }}
                >
                  <Text style={[styles.modalItemText, isSelected && styles.modalItemTextSelected]}>
                    {item}
                  </Text>
                  {isSelected && (
                    <Feather name="check" size={18} color={Colors.primary} />
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
          {multiSelect && (
            <Pressable style={styles.modalDone} onPress={onClose}>
              <Text style={styles.modalDoneText}>Done</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );

  if (step === 1) {
    return (
      <View style={styles.screen}>
        <LinearGradient colors={['#FFF7ED', '#FFFFFF']} style={StyleSheet.absoluteFill} />
        <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 12 }]}>
          {renderProgress()}
          {renderStepNumber()}
        </View>
        <RNAnimated.View style={[styles.body, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.iconCircle}>
            <LinearGradient colors={['#FEF3C7', '#FDE68A']} style={styles.iconGradient}>
              <Feather name="map-pin" size={28} color="#D97706" />
            </LinearGradient>
          </View>
          <Text style={styles.headline}>Where does your{'\n'}story begin?</Text>
          <Text style={styles.subline}>
            Knowing your roots helps us connect you with people who share your journey.
          </Text>

          <Pressable
            style={[styles.dropdownTrigger, countryOfOrigin ? styles.dropdownSelected : null]}
            onPress={() => setShowCountryPicker(true)}
          >
            <Feather name="globe" size={20} color={countryOfOrigin ? Colors.primary : '#9CA3AF'} />
            <Text style={[
              styles.dropdownText,
              countryOfOrigin ? styles.dropdownTextFilled : null,
            ]}>
              {countryOfOrigin || 'Select your country of origin'}
            </Text>
            <Feather name="chevron-down" size={20} color="#9CA3AF" />
          </Pressable>

          {countryOfOrigin ? (
            <View style={styles.selectionConfirm}>
              <Feather name="check-circle" size={16} color={Colors.success} />
              <Text style={styles.selectionConfirmText}>{countryOfOrigin}</Text>
            </View>
          ) : null}
        </RNAnimated.View>
        {renderCTA(handleStep1Next, !countryOfOrigin, 'Continue')}
        {renderPickerModal(
          showCountryPicker,
          () => setShowCountryPicker(false),
          countrySearch,
          setCountrySearch,
          filteredCountries,
          countryOfOrigin,
          (c) => { setCountryOfOrigin(c); if (Platform.OS !== 'web') Haptics.selectionAsync(); },
          false,
          'Search countries...',
        )}
      </View>
    );
  }

  if (step === 2) {
    return (
      <View style={styles.screen}>
        <LinearGradient colors={['#FAF5FF', '#FFFFFF']} style={StyleSheet.absoluteFill} />
        <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 12 }]}>
          <Pressable onPress={() => animateToStep(1)} style={styles.backBtn} hitSlop={12}>
            <Feather name="arrow-left" size={22} color="#111827" />
          </Pressable>
          <View style={{ flex: 1 }}>{renderProgress()}</View>
          <View style={{ width: 36 }} />
        </View>
        {renderStepNumber()}
        <RNAnimated.ScrollView
          style={[styles.scrollBody]}
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        >
          <RNAnimated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
            <View style={styles.iconCircle}>
              <LinearGradient colors={['#F3E8FF', '#E9D5FF']} style={styles.iconGradient}>
                <Feather name="users" size={28} color="#7C3AED" />
              </LinearGradient>
            </View>
            <Text style={styles.headline}>Find your people</Text>
            <Text style={styles.subline}>
              Select the communities you identify with. These help us personalize your experience.
            </Text>

            {selectedCommunities.length > 0 && (
              <View style={styles.selectionBar}>
                <Text style={styles.selectionBarCount}>{selectedCommunities.length} selected</Text>
                <Pressable onPress={() => { setSelectedCommunities([]); setPrimaryCommunity(null); }}>
                  <Text style={styles.selectionBarClear}>Clear</Text>
                </Pressable>
              </View>
            )}

            {isLoadingCommunities ? (
              <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />
            ) : (
              COMMUNITY_GROUPS.map(group => {
                const groupCommunities = communities.filter(c => c.type === group.type);
                if (groupCommunities.length === 0) return null;
                const isExpanded = expandedGroups.includes(group.type);
                const selectedInGroup = groupCommunities.filter(c => selectedCommunities.includes(c.id)).length;

                return (
                  <View key={group.type} style={styles.groupCard}>
                    <Pressable style={styles.groupHeader} onPress={() => toggleGroup(group.type)}>
                      <View style={[styles.groupDot, { backgroundColor: group.color }]} />
                      <View style={styles.groupInfo}>
                        <Text style={styles.groupName}>{group.label}</Text>
                        {selectedInGroup > 0 && (
                          <View style={[styles.groupBadge, { backgroundColor: group.color + '18' }]}>
                            <Text style={[styles.groupBadgeText, { color: group.color }]}>{selectedInGroup}</Text>
                          </View>
                        )}
                      </View>
                      <Feather name={isExpanded ? 'chevron-up' : 'chevron-down'} size={18} color="#9CA3AF" />
                    </Pressable>
                    {isExpanded && (
                      <View style={styles.groupPills}>
                        {groupCommunities.map(c => {
                          const isSelected = selectedCommunities.includes(c.id);
                          return (
                            <Pressable
                              key={c.id}
                              style={[
                                styles.pill,
                                isSelected && { backgroundColor: group.color + '12', borderColor: group.color },
                              ]}
                              onPress={() => toggleCommunity(c.id)}
                            >
                              <Text style={[
                                styles.pillText,
                                isSelected && { color: group.color, fontFamily: 'Inter_600SemiBold' },
                              ]}>
                                {c.name}
                              </Text>
                              {isSelected && (
                                <Feather name="check" size={14} color={group.color} />
                              )}
                            </Pressable>
                          );
                        })}
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </RNAnimated.View>
        </RNAnimated.ScrollView>
        {renderCTA(handleStep2Next, selectedCommunities.length === 0, 'Continue')}
      </View>
    );
  }

  if (step === 3) {
    return (
      <View style={styles.screen}>
        <LinearGradient colors={['#EFF6FF', '#FFFFFF']} style={StyleSheet.absoluteFill} />
        <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 12 }]}>
          <Pressable onPress={() => animateToStep(2)} style={styles.backBtn} hitSlop={12}>
            <Feather name="arrow-left" size={22} color="#111827" />
          </Pressable>
          <View style={{ flex: 1 }}>{renderProgress()}</View>
          <View style={{ width: 36 }} />
        </View>
        {renderStepNumber()}
        <RNAnimated.View style={[styles.body, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.iconCircle}>
            <LinearGradient colors={['#DBEAFE', '#BFDBFE']} style={styles.iconGradient}>
              <Feather name="message-circle" size={28} color="#2563EB" />
            </LinearGradient>
          </View>
          <Text style={styles.headline}>What languages{'\n'}feel like home?</Text>
          <Text style={styles.subline}>
            {"We'll match you with community members and services in your languages."}
          </Text>

          <Pressable
            style={[styles.dropdownTrigger, selectedLanguages.length > 0 ? styles.dropdownSelected : null]}
            onPress={() => setShowLanguagePicker(true)}
          >
            <Feather name="globe" size={20} color={selectedLanguages.length > 0 ? Colors.primary : '#9CA3AF'} />
            <Text style={[
              styles.dropdownText,
              selectedLanguages.length > 0 ? styles.dropdownTextFilled : null,
            ]}>
              {selectedLanguages.length > 0
                ? `${selectedLanguages.length} language${selectedLanguages.length > 1 ? 's' : ''} selected`
                : 'Add your languages'}
            </Text>
            <Feather name="chevron-down" size={20} color="#9CA3AF" />
          </Pressable>

          {selectedLanguages.length > 0 && (
            <View style={styles.selectedTags}>
              {selectedLanguages.map(lang => (
                <Pressable
                  key={lang}
                  style={styles.selectedTag}
                  onPress={() => toggleLanguage(lang)}
                >
                  <Text style={styles.selectedTagText}>{lang}</Text>
                  <Feather name="x" size={14} color="#2563EB" />
                </Pressable>
              ))}
            </View>
          )}
        </RNAnimated.View>
        {renderCTA(handleStep3Next, selectedLanguages.length === 0, 'Continue')}
        {renderPickerModal(
          showLanguagePicker,
          () => setShowLanguagePicker(false),
          languageSearch,
          setLanguageSearch,
          filteredLanguages,
          selectedLanguages,
          toggleLanguage,
          true,
          'Search languages...',
        )}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <LinearGradient colors={['#FFF7ED', '#FFFFFF']} style={StyleSheet.absoluteFill} />
      <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 12 }]}>
        <Pressable onPress={() => animateToStep(3)} style={styles.backBtn} hitSlop={12}>
          <Feather name="arrow-left" size={22} color="#111827" />
        </Pressable>
        <View style={{ flex: 1 }}>{renderProgress()}</View>
        <View style={{ width: 36 }} />
      </View>
      {renderStepNumber()}
      <RNAnimated.ScrollView
        style={styles.scrollBody}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <RNAnimated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <View style={styles.iconCircle}>
            <LinearGradient colors={[Colors.primary + '25', Colors.primary + '15']} style={styles.iconGradient}>
              <Feather name="compass" size={28} color={Colors.primary} />
            </LinearGradient>
          </View>
          <Text style={styles.headline}>What brings you{'\n'}to VillaGo?</Text>
          <Text style={styles.subline}>
            VillaGo is where your diaspora community comes together. How would you like to participate?
          </Text>

          <View style={styles.roleCards}>
            <Pressable
              style={[
                styles.roleCard,
                userType === 'seeker' && styles.roleCardActive,
              ]}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.selectionAsync();
                setUserType('seeker');
              }}
            >
              <LinearGradient
                colors={userType === 'seeker' ? ['#DBEAFE', '#EFF6FF'] : ['#F9FAFB', '#F3F4F6']}
                style={styles.roleIconCircle}
              >
                <Feather name="users" size={24} color={userType === 'seeker' ? '#2563EB' : '#9CA3AF'} />
              </LinearGradient>
              <Text style={[styles.roleTitle, userType === 'seeker' && { color: '#111827' }]}>
                Connect with my community
              </Text>
              <Text style={styles.roleDesc}>
                Find events, ask questions, discover trusted professionals from your diaspora
              </Text>
              {userType === 'seeker' && (
                <View style={styles.roleCheckMark}>
                  <Feather name="check" size={16} color="#FFF" />
                </View>
              )}
            </Pressable>

            <Pressable
              style={[
                styles.roleCard,
                userType === 'vendor' && styles.roleCardActive,
              ]}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.selectionAsync();
                setUserType('vendor');
              }}
            >
              <LinearGradient
                colors={userType === 'vendor' ? ['#FEF3C7', '#FDE68A'] : ['#F9FAFB', '#F3F4F6']}
                style={styles.roleIconCircle}
              >
                <Feather name="briefcase" size={24} color={userType === 'vendor' ? '#D97706' : '#9CA3AF'} />
              </LinearGradient>
              <Text style={[styles.roleTitle, userType === 'vendor' && { color: '#111827' }]}>
                Offer my expertise
              </Text>
              <Text style={styles.roleDesc}>
                Share your skills, grow your business within the community you know best
              </Text>
              {userType === 'vendor' && (
                <View style={[styles.roleCheckMark, { backgroundColor: '#D97706' }]}>
                  <Feather name="check" size={16} color="#FFF" />
                </View>
              )}
            </Pressable>
          </View>

          <Text style={styles.interestsHeading}>Topics you care about</Text>
          <Text style={styles.interestsSubheading}>Optional — helps us personalize your feed</Text>
          <View style={styles.interestsWrap}>
            {interestCategories.map(cat => {
              const isSelected = selectedInterests.includes(cat.name);
              return (
                <Pressable
                  key={cat.id}
                  style={[
                    styles.interestPill,
                    isSelected && { backgroundColor: cat.color + '12', borderColor: cat.color },
                  ]}
                  onPress={() => toggleInterest(cat.name)}
                >
                  <Feather name={cat.icon as any} size={15} color={isSelected ? cat.color : '#9CA3AF'} />
                  <Text style={[
                    styles.interestPillText,
                    isSelected && { color: cat.color, fontFamily: 'Inter_600SemiBold' },
                  ]}>{cat.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </RNAnimated.View>
      </RNAnimated.ScrollView>
      {renderCTA(handleComplete, !userType, 'Get Started')}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 4,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 6,
    flex: 1,
  },
  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  progressFilled: {
    backgroundColor: Colors.primary,
  },
  progressEmpty: {
    backgroundColor: '#E5E7EB',
  },
  stepLabel: {
    textAlign: 'center',
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: '#9CA3AF',
    paddingVertical: 8,
  },
  body: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 12,
  },
  scrollBody: {
    flex: 1,
    paddingHorizontal: 28,
  },
  iconCircle: {
    marginBottom: 20,
  },
  iconGradient: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headline: {
    fontSize: 30,
    fontFamily: 'Inter_700Bold',
    color: '#111827',
    lineHeight: 38,
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  subline: {
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
    lineHeight: 24,
    marginBottom: 28,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 18,
    height: 56,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  dropdownSelected: {
    borderColor: Colors.primary + '60',
    backgroundColor: Colors.primary + '04',
  },
  dropdownText: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
  },
  dropdownTextFilled: {
    color: '#111827',
    fontFamily: 'Inter_500Medium',
  },
  selectionConfirm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    paddingHorizontal: 4,
  },
  selectionConfirmText: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    color: Colors.success,
  },
  selectedTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  selectedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#EFF6FF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  selectedTagText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: '#2563EB',
  },
  selectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  selectionBarCount: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  selectionBarClear: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: '#9CA3AF',
  },
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    overflow: 'hidden',
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  groupDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  groupInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupName: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#111827',
  },
  groupBadge: {
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 8,
  },
  groupBadgeText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  groupPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 24,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  pillText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: '#6B7280',
  },
  roleCards: {
    gap: 14,
    marginBottom: 32,
  },
  roleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    position: 'relative' as const,
  },
  roleCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '04',
  },
  roleIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  roleTitle: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: '#374151',
    marginBottom: 6,
  },
  roleDesc: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
    lineHeight: 20,
  },
  roleCheckMark: {
    position: 'absolute' as const,
    top: 16,
    right: 16,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  interestsHeading: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: '#111827',
    marginBottom: 4,
  },
  interestsSubheading: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
    marginBottom: 14,
  },
  interestsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  interestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  interestPillText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: '#6B7280',
  },
  ctaContainer: {
    paddingHorizontal: 28,
    paddingTop: 12,
  },
  ctaButton: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  ctaDisabled: {
    backgroundColor: '#D1D5DB',
    shadowOpacity: 0,
    elevation: 0,
  },
  ctaText: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '75%',
    paddingTop: 12,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    paddingHorizontal: 16,
    height: 48,
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    gap: 10,
    marginBottom: 8,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: '#111827',
  },
  modalList: {
    paddingHorizontal: 8,
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginHorizontal: 4,
    borderRadius: 12,
  },
  modalItemSelected: {
    backgroundColor: Colors.primary + '08',
  },
  modalItemText: {
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: '#374151',
  },
  modalItemTextSelected: {
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  modalDone: {
    marginHorizontal: 20,
    marginTop: 12,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  modalDoneText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
});
