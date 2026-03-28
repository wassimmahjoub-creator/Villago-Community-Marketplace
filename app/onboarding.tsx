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
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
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
  'Somalia', 'Ethiopia', 'Nigeria', 'Haiti', 'Jamaica', 'Trinidad & Tobago',
  'Ghana', 'Kenya', 'DR Congo', 'Cameroon', 'Senegal', 'Eritrea',
  'India', 'Pakistan', 'Bangladesh', 'Philippines', 'Vietnam', 'China',
  'Mexico', 'Colombia', 'Venezuela', 'Brazil', 'Cuba', 'El Salvador',
  'Syria', 'Iraq', 'Afghanistan', 'Iran', 'Lebanon', 'Palestine',
  'Ukraine', 'Poland', 'Romania', 'Turkey', 'Morocco', 'Algeria',
  'South Korea', 'Japan', 'Myanmar', 'Nepal', 'Sri Lanka', 'Thailand',
  'Guatemala', 'Honduras', 'Peru', 'Dominican Republic', 'Ecuador', 'Chile',
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { refreshUser } = useApp();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [countryOfOrigin, setCountryOfOrigin] = useState('');
  const [countrySearch, setCountrySearch] = useState('');
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [selectedCommunities, setSelectedCommunities] = useState<string[]>([]);
  const [primaryCommunity, setPrimaryCommunity] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [languageSearch, setLanguageSearch] = useState('');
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
        if (primaryCommunity === id) setPrimaryCommunity(null);
        return prev.filter(c => c !== id);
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

  const renderProgressBar = () => (
    <View style={styles.progressContainer}>
      {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.progressDot,
            i < step && { backgroundColor: Colors.primary },
            i === step - 1 && styles.progressDotActive,
          ]}
        />
      ))}
    </View>
  );

  const renderBottom = (onPress: () => void, disabled: boolean, label: string) => (
    <View style={[styles.stepBottom, { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16) }]}>
      <Pressable
        style={({ pressed }) => [
          styles.continueButton,
          (disabled || isSubmitting) && styles.continueButtonDisabled,
          pressed && !disabled && { transform: [{ scale: 0.98 }] },
        ]}
        onPress={onPress}
        disabled={disabled || isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <View style={styles.buttonInner}>
            <Text style={[styles.continueButtonText, disabled && { opacity: 0.5 }]}>
              {label}
            </Text>
            <Feather name="arrow-right" size={20} color="#FFFFFF" style={disabled ? { opacity: 0.5 } : undefined} />
          </View>
        )}
      </Pressable>
    </View>
  );

  if (step === 1) {
    return (
      <View style={[styles.container, { backgroundColor: '#FFFBF8' }]}>
        <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12 }]}>
          <View style={styles.backPlaceholder} />
          {renderProgressBar()}
          <View style={styles.backPlaceholder} />
        </View>

        <RNAnimated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.stepIndicator}>
            <View style={[styles.stepIconBg, { backgroundColor: '#FEF3C7' }]}>
              <Feather name="map-pin" size={24} color="#F59E0B" />
            </View>
          </View>
          <Text style={styles.headline}>Where does your{'\n'}story begin?</Text>
          <Text style={styles.subtitle}>
            Your country of origin helps us connect you with your community
          </Text>

          <View style={styles.searchBar}>
            <Feather name="search" size={18} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search countries..."
              placeholderTextColor="#9CA3AF"
              value={countrySearch}
              onChangeText={setCountrySearch}
            />
          </View>

          <ScrollView
            style={styles.listScroll}
            contentContainerStyle={styles.countryGrid}
            showsVerticalScrollIndicator={false}
          >
            {filteredCountries.map(country => {
              const isSelected = countryOfOrigin === country;
              return (
                <Pressable
                  key={country}
                  style={[
                    styles.countryChip,
                    isSelected && styles.countryChipSelected,
                  ]}
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.selectionAsync();
                    setCountryOfOrigin(country);
                  }}
                >
                  <Text style={[
                    styles.countryChipText,
                    isSelected && styles.countryChipTextSelected,
                  ]}>
                    {country}
                  </Text>
                  {isSelected && (
                    <View style={styles.chipCheck}>
                      <Feather name="check" size={14} color="#FFFFFF" />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </RNAnimated.View>

        {renderBottom(handleStep1Next, !countryOfOrigin, 'Continue')}
      </View>
    );
  }

  if (step === 2) {
    return (
      <View style={[styles.container, { backgroundColor: '#FFFBF8' }]}>
        <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12 }]}>
          <Pressable onPress={() => animateToStep(1)} style={styles.backBtn} hitSlop={12}>
            <Feather name="arrow-left" size={22} color="#111827" />
          </Pressable>
          {renderProgressBar()}
          <View style={styles.backPlaceholder} />
        </View>

        <RNAnimated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.stepIndicator}>
            <View style={[styles.stepIconBg, { backgroundColor: '#F3E8FF' }]}>
              <Feather name="users" size={24} color="#A855F7" />
            </View>
          </View>
          <Text style={styles.headline}>Find your people</Text>
          <Text style={styles.subtitle}>
            Select the communities you identify with. Tap a group to explore.
          </Text>

          {selectedCommunities.length > 0 && (
            <View style={styles.selectedBar}>
              <Text style={styles.selectedBarText}>{selectedCommunities.length} selected</Text>
              <Pressable onPress={() => { setSelectedCommunities([]); setPrimaryCommunity(null); }}>
                <Text style={styles.clearText}>Clear all</Text>
              </Pressable>
            </View>
          )}

          {isLoadingCommunities ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : (
            <ScrollView
              style={styles.listScroll}
              contentContainerStyle={{ paddingBottom: 20 }}
              showsVerticalScrollIndicator={false}
            >
              {COMMUNITY_GROUPS.map(group => {
                const groupCommunities = communities.filter(c => c.type === group.type);
                if (groupCommunities.length === 0) return null;
                const isExpanded = expandedGroups.includes(group.type);
                const selectedInGroup = groupCommunities.filter(c => selectedCommunities.includes(c.id)).length;

                return (
                  <View key={group.type} style={styles.groupCard}>
                    <Pressable
                      style={styles.groupHeader}
                      onPress={() => toggleGroup(group.type)}
                    >
                      <View style={[styles.groupIconBg, { backgroundColor: group.color + '18' }]}>
                        <Feather name={group.icon as any} size={18} color={group.color} />
                      </View>
                      <View style={styles.groupInfo}>
                        <Text style={styles.groupLabel}>{group.label}</Text>
                        <Text style={styles.groupCount}>
                          {groupCommunities.length} communities
                          {selectedInGroup > 0 ? ` \u00B7 ${selectedInGroup} joined` : ''}
                        </Text>
                      </View>
                      <Feather
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={20}
                        color="#9CA3AF"
                      />
                    </Pressable>

                    {isExpanded && (
                      <View style={styles.groupItems}>
                        {groupCommunities.map(c => {
                          const isSelected = selectedCommunities.includes(c.id);
                          const isPrimary = primaryCommunity === c.id;
                          return (
                            <Pressable
                              key={c.id}
                              style={[
                                styles.communityPill,
                                isSelected && { backgroundColor: group.color + '15', borderColor: group.color + '40' },
                              ]}
                              onPress={() => toggleCommunity(c.id)}
                              onLongPress={() => {
                                if (isSelected) {
                                  setPrimaryCommunity(c.id);
                                  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                                }
                              }}
                            >
                              <Text style={[
                                styles.communityPillText,
                                isSelected && { color: group.color, fontFamily: 'Inter_600SemiBold' },
                              ]}>
                                {c.name}
                              </Text>
                              {isSelected && (
                                <View style={[styles.miniCheck, { backgroundColor: group.color }]}>
                                  <Feather name="check" size={10} color="#FFF" />
                                </View>
                              )}
                              {isPrimary && (
                                <View style={[styles.primaryTag, { backgroundColor: group.color }]}>
                                  <Feather name="star" size={8} color="#FFF" />
                                </View>
                              )}
                            </Pressable>
                          );
                        })}
                      </View>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          )}
        </RNAnimated.View>

        {renderBottom(handleStep2Next, selectedCommunities.length === 0, 'Continue')}
      </View>
    );
  }

  if (step === 3) {
    return (
      <View style={[styles.container, { backgroundColor: '#FFFBF8' }]}>
        <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12 }]}>
          <Pressable onPress={() => animateToStep(2)} style={styles.backBtn} hitSlop={12}>
            <Feather name="arrow-left" size={22} color="#111827" />
          </Pressable>
          {renderProgressBar()}
          <View style={styles.backPlaceholder} />
        </View>

        <RNAnimated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.stepIndicator}>
            <View style={[styles.stepIconBg, { backgroundColor: '#DBEAFE' }]}>
              <Feather name="message-circle" size={24} color="#3B82F6" />
            </View>
          </View>
          <Text style={styles.headline}>What languages{'\n'}feel like home?</Text>
          <Text style={styles.subtitle}>
            Select all the languages you speak. We'll match you with providers who speak your language.
          </Text>

          <View style={styles.searchBar}>
            <Feather name="search" size={18} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search languages..."
              placeholderTextColor="#9CA3AF"
              value={languageSearch}
              onChangeText={setLanguageSearch}
            />
          </View>

          {selectedLanguages.length > 0 && (
            <View style={styles.selectedBar}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 36 }}>
                {selectedLanguages.map(lang => (
                  <Pressable
                    key={lang}
                    style={styles.selectedLangChip}
                    onPress={() => toggleLanguage(lang)}
                  >
                    <Text style={styles.selectedLangText}>{lang}</Text>
                    <Feather name="x" size={14} color={Colors.primary} />
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          <ScrollView
            style={styles.listScroll}
            contentContainerStyle={styles.languageGrid}
            showsVerticalScrollIndicator={false}
          >
            {filteredLanguages.map(lang => {
              const isSelected = selectedLanguages.includes(lang);
              return (
                <Pressable
                  key={lang}
                  style={[
                    styles.langChip,
                    isSelected && styles.langChipSelected,
                  ]}
                  onPress={() => toggleLanguage(lang)}
                >
                  <Text style={[
                    styles.langChipText,
                    isSelected && styles.langChipTextSelected,
                  ]}>
                    {lang}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </RNAnimated.View>

        {renderBottom(handleStep3Next, selectedLanguages.length === 0, 'Continue')}
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: '#FFFBF8' }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12 }]}>
        <Pressable onPress={() => animateToStep(3)} style={styles.backBtn} hitSlop={12}>
          <Feather name="arrow-left" size={22} color="#111827" />
        </Pressable>
        {renderProgressBar()}
        <View style={styles.backPlaceholder} />
      </View>

      <RNAnimated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.stepIndicator}>
          <View style={[styles.stepIconBg, { backgroundColor: Colors.primary + '18' }]}>
            <Feather name="compass" size={24} color={Colors.primary} />
          </View>
        </View>
        <Text style={styles.headline}>How will you{'\n'}use VillaGo?</Text>
        <Text style={styles.subtitle}>Choose your role and what services interest you.</Text>

        <ScrollView
          style={styles.listScroll}
          contentContainerStyle={{ paddingBottom: 20 }}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.roleCards}>
            <Pressable
              style={[
                styles.roleCard,
                userType === 'seeker' && { borderColor: Colors.primary, backgroundColor: Colors.primary + '08' },
              ]}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.selectionAsync();
                setUserType('seeker');
              }}
            >
              <View style={[styles.roleIconBg, { backgroundColor: '#DBEAFE' }]}>
                <Feather name="search" size={22} color="#3B82F6" />
              </View>
              <View style={styles.roleInfo}>
                <Text style={styles.roleTitle}>Looking for services</Text>
                <Text style={styles.roleDesc}>Find trusted community professionals</Text>
              </View>
              {userType === 'seeker' && (
                <View style={[styles.roleCheck, { backgroundColor: Colors.primary }]}>
                  <Feather name="check" size={14} color="#FFF" />
                </View>
              )}
            </Pressable>

            <Pressable
              style={[
                styles.roleCard,
                userType === 'vendor' && { borderColor: Colors.primary, backgroundColor: Colors.primary + '08' },
              ]}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.selectionAsync();
                setUserType('vendor');
              }}
            >
              <View style={[styles.roleIconBg, { backgroundColor: '#FEF3C7' }]}>
                <Feather name="briefcase" size={22} color="#F59E0B" />
              </View>
              <View style={styles.roleInfo}>
                <Text style={styles.roleTitle}>I offer services</Text>
                <Text style={styles.roleDesc}>Grow your business in the community</Text>
              </View>
              {userType === 'vendor' && (
                <View style={[styles.roleCheck, { backgroundColor: Colors.primary }]}>
                  <Feather name="check" size={14} color="#FFF" />
                </View>
              )}
            </Pressable>
          </View>

          <Text style={styles.interestsLabel}>What services interest you?</Text>
          <View style={styles.interestsGrid}>
            {interestCategories.map(cat => {
              const isSelected = selectedInterests.includes(cat.name);
              return (
                <Pressable
                  key={cat.id}
                  style={[
                    styles.interestChip,
                    isSelected && { backgroundColor: cat.color + '15', borderColor: cat.color + '40' },
                  ]}
                  onPress={() => toggleInterest(cat.name)}
                >
                  <Feather name={cat.icon as any} size={16} color={isSelected ? cat.color : '#9CA3AF'} />
                  <Text style={[
                    styles.interestChipText,
                    isSelected && { color: cat.color, fontFamily: 'Inter_600SemiBold' },
                  ]}>
                    {cat.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </RNAnimated.View>

      {renderBottom(handleComplete, !userType, 'Get Started')}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 8,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPlaceholder: {
    width: 36,
  },
  progressContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  progressDot: {
    height: 4,
    flex: 1,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
  },
  progressDotActive: {
    backgroundColor: Colors.primary,
    height: 6,
    borderRadius: 3,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  stepIndicator: {
    marginBottom: 16,
  },
  stepIconBg: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headline: {
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    color: '#111827',
    lineHeight: 36,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
    lineHeight: 22,
    marginBottom: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: '#111827',
  },
  listScroll: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingBottom: 20,
  },
  countryChip: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countryChipSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '08',
  },
  countryChipText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: '#374151',
  },
  countryChipTextSelected: {
    color: Colors.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  chipCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  selectedBarText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  clearText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: '#9CA3AF',
  },
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    marginBottom: 10,
    overflow: 'hidden',
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  groupIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupInfo: {
    flex: 1,
  },
  groupLabel: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#111827',
  },
  groupCount: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
    marginTop: 2,
  },
  groupItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 8,
  },
  communityPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  communityPillText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: '#6B7280',
  },
  miniCheck: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryTag: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  languageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingBottom: 20,
  },
  langChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  langChipSelected: {
    borderColor: '#3B82F6',
    backgroundColor: '#EFF6FF',
  },
  langChipText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: '#374151',
  },
  langChipTextSelected: {
    color: '#3B82F6',
    fontFamily: 'Inter_600SemiBold',
  },
  selectedLangChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Colors.primary + '12',
    borderRadius: 16,
    marginRight: 8,
  },
  selectedLangText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  roleCards: {
    gap: 12,
    marginBottom: 24,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    gap: 14,
  },
  roleIconBg: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleInfo: {
    flex: 1,
  },
  roleTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#111827',
  },
  roleDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
    marginTop: 2,
  },
  roleCheck: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  interestsLabel: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#111827',
    marginBottom: 12,
  },
  interestsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  interestChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  interestChipText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: '#6B7280',
  },
  stepBottom: {
    paddingHorizontal: 24,
    paddingTop: 12,
    backgroundColor: '#FFFBF8',
  },
  continueButton: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
  },
  continueButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  continueButtonText: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
