import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Platform,
  ActivityIndicator,
  Animated as RNAnimated,
  Modal,
  KeyboardAvoidingView,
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
import { COMMUNITY_GROUPS, COMMON_LANGUAGES, SERVICE_CATEGORIES, INTEREST_GROUPS, COUNTRIES, getLanguagesForCountry, getDialectsForCountry } from '@/lib/data';

const TOTAL_STEPS = 3;

interface CommunityItem {
  id: string;
  name: string;
  type: string;
  color: string;
  icon: string;
}

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { refreshUser } = useApp();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [countryOfOrigin, setCountryOfOrigin] = useState('');
  const [countrySearch, setCountrySearch] = useState('');
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [cityOfOrigin, setCityOfOrigin] = useState('');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [languageSearch, setLanguageSearch] = useState('');
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [dialects, setDialects] = useState<string[]>([]);
  const [dialectInput, setDialectInput] = useState('');
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [selectedCommunities, setSelectedCommunities] = useState<string[]>([]);
  const [primaryCommunity, setPrimaryCommunity] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const [userType, setUserType] = useState<'seeker' | 'vendor' | null>(null);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingCommunities, setIsLoadingCommunities] = useState(true);
  const [expandedInterestGroups, setExpandedInterestGroups] = useState<string[]>(['Settling In']);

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
      RNAnimated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: false }),
      RNAnimated.timing(slideAnim, { toValue: -20, duration: 150, useNativeDriver: false }),
    ]).start(() => {
      setStep(nextStep);
      slideAnim.setValue(20);
      RNAnimated.parallel([
        RNAnimated.timing(fadeAnim, { toValue: 1, duration: 250, useNativeDriver: false }),
        RNAnimated.timing(slideAnim, { toValue: 0, duration: 250, useNativeDriver: false }),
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

  const addDialect = () => {
    const trimmed = dialectInput.trim();
    if (trimmed && !dialects.includes(trimmed)) {
      if (Platform.OS !== 'web') Haptics.selectionAsync();
      setDialects(prev => [...prev, trimmed]);
    }
    setDialectInput('');
  };

  const removeDialect = (d: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setDialects(prev => prev.filter(x => x !== d));
  };

  const toggleInterestGroup = (groupLabel: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setExpandedInterestGroups(prev =>
      prev.includes(groupLabel) ? prev.filter(g => g !== groupLabel) : [...prev, groupLabel]
    );
  };

  const toggleInterest = (catName: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSelectedInterests(prev =>
      prev.includes(catName) ? prev.filter(i => i !== catName) : [...prev, catName]
    );
  };

  const handleStep1Next = async () => {
    if (!countryOfOrigin || selectedLanguages.length === 0) return;
    setIsSubmitting(true);
    try {
      await apiRequest('PUT', '/api/user/profile', {
        countryOfOrigin,
        cityOfOrigin: cityOfOrigin || undefined,
        languages: selectedLanguages,
        dialects: dialects.length > 0 ? dialects : undefined,
      });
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

  const canContinueStep1 = countryOfOrigin.length > 0 && selectedLanguages.length > 0;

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
          <>
            <Text style={[styles.ctaText, disabled && { opacity: 0.6 }]}>{label}</Text>
            <Feather name="arrow-right" size={18} color="#FFFFFF" style={disabled ? { opacity: 0.6 } : undefined} />
          </>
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
          <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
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
        </View>
        {renderStepNumber()}
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={0}
        >
          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={{ paddingBottom: 20 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <RNAnimated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
              <View style={styles.infoBanner}>
                <Feather name="globe" size={16} color={Colors.primary} />
                <Text style={styles.infoBannerText}>
                  {"This helps us connect you with your community"}
                </Text>
              </View>

              <Text style={styles.fieldLabel}>
                {"Country of origin "}
                <Text style={styles.required}>*</Text>
              </Text>
              <Text style={styles.fieldHint}>Your birth country or primary country of origin</Text>
              <Pressable
                style={[styles.dropdownTrigger, countryOfOrigin ? styles.dropdownSelected : null]}
                onPress={() => setShowCountryPicker(true)}
              >
                <Text style={[
                  styles.dropdownText,
                  countryOfOrigin ? styles.dropdownTextFilled : null,
                ]}>
                  {countryOfOrigin || 'Select a country'}
                </Text>
                <Feather name="chevron-down" size={20} color="#9CA3AF" />
              </Pressable>

              <Text style={[styles.fieldLabel, { marginTop: 24 }]}>City / Region of origin</Text>
              <Text style={styles.fieldHint}>Helps refine community matching</Text>
              <View style={styles.textInputContainer}>
                <Feather name="map-pin" size={16} color="#9CA3AF" />
                <TextInput
                  style={styles.textInputField}
                  placeholder="e.g., Casablanca, Lagos, Port-au-Prince..."
                  placeholderTextColor="#9CA3AF"
                  value={cityOfOrigin}
                  onChangeText={setCityOfOrigin}
                />
              </View>

              <Text style={[styles.fieldLabel, { marginTop: 24 }]}>
                {"Languages you speak "}
                <Text style={styles.required}>*</Text>
              </Text>
              <Text style={styles.fieldHint}>Select all the languages you speak</Text>
              <Pressable
                style={[styles.dropdownTrigger, selectedLanguages.length > 0 ? styles.dropdownSelected : null]}
                onPress={() => setShowLanguagePicker(true)}
              >
                <Text style={[
                  styles.dropdownText,
                  selectedLanguages.length > 0 ? styles.dropdownTextFilled : null,
                ]}>
                  {selectedLanguages.length > 0
                    ? `${selectedLanguages.length} selected`
                    : 'Select languages'}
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
                      <Feather name="x" size={13} color={Colors.primary} />
                    </Pressable>
                  ))}
                </View>
              )}

              <Text style={[styles.fieldLabel, { marginTop: 24 }]}>Dialects you speak</Text>
              <Text style={styles.fieldHint}>Specific dialects help find the right match</Text>
              <View style={styles.textInputContainer}>
                <Feather name="message-circle" size={16} color="#9CA3AF" />
                <TextInput
                  style={styles.textInputField}
                  placeholder="Type a dialect and press Enter..."
                  placeholderTextColor="#9CA3AF"
                  value={dialectInput}
                  onChangeText={setDialectInput}
                  onSubmitEditing={addDialect}
                  returnKeyType="done"
                />
              </View>
              <Text style={styles.dialectHelpText}>
                {"No suggestion? Type freely and press Enter."}
              </Text>
              {dialects.length > 0 && (
                <View style={styles.selectedTags}>
                  {dialects.map(d => (
                    <Pressable
                      key={d}
                      style={styles.selectedTag}
                      onPress={() => removeDialect(d)}
                    >
                      <Text style={styles.selectedTagText}>{d}</Text>
                      <Feather name="x" size={13} color={Colors.primary} />
                    </Pressable>
                  ))}
                </View>
              )}
            </RNAnimated.View>
          </ScrollView>
        </KeyboardAvoidingView>
        {renderCTA(handleStep1Next, !canContinueStep1, 'Continue')}
        {renderPickerModal(
          showCountryPicker,
          () => setShowCountryPicker(false),
          countrySearch,
          setCountrySearch,
          filteredCountries,
          countryOfOrigin,
          (c) => {
            setCountryOfOrigin(c);
            if (Platform.OS !== 'web') Haptics.selectionAsync();
            const suggestedLangs = getLanguagesForCountry(c);
            if (suggestedLangs.length > 0) {
              setSelectedLanguages(prev => {
                const merged = new Set([...prev, ...suggestedLangs.filter(l => COMMON_LANGUAGES.includes(l))]);
                return Array.from(merged);
              });
            }
            const suggestedDialects = getDialectsForCountry(c);
            if (suggestedDialects.length > 0) {
              setDialects(prev => {
                const merged = new Set([...prev, ...suggestedDialects]);
                return Array.from(merged);
              });
            }
          },
          false,
          'Search countries...',
        )}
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
          style={styles.scrollBody}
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

  return (
    <View style={styles.screen}>
      <LinearGradient colors={['#FFF7ED', '#FFFFFF']} style={StyleSheet.absoluteFill} />
      <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 12 }]}>
        <Pressable onPress={() => animateToStep(2)} style={styles.backBtn} hitSlop={12}>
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
          <Text style={styles.headline}>Almost there!</Text>
          <Text style={styles.subline}>
            {"How would you like to participate in the VillaGo community?"}
          </Text>

          <View style={styles.roleCards}>
            <Pressable
              style={[styles.roleCard, userType === 'seeker' && styles.roleCardActive]}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.selectionAsync();
                setUserType('seeker');
              }}
            >
              <View style={styles.roleCardRow}>
                <View style={[styles.roleIcon, { backgroundColor: '#DBEAFE' }]}>
                  <Feather name="users" size={20} color="#2563EB" />
                </View>
                <View style={styles.roleCardContent}>
                  <Text style={[styles.roleTitle, userType === 'seeker' && { color: '#111827' }]}>
                    Connect with my community
                  </Text>
                  <Text style={styles.roleDesc}>
                    Events, questions, trusted professionals
                  </Text>
                </View>
                {userType === 'seeker' && (
                  <View style={styles.roleCheckMark}>
                    <Feather name="check" size={14} color="#FFF" />
                  </View>
                )}
              </View>
            </Pressable>

            <Pressable
              style={[styles.roleCard, userType === 'vendor' && styles.roleCardActive]}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.selectionAsync();
                setUserType('vendor');
              }}
            >
              <View style={styles.roleCardRow}>
                <View style={[styles.roleIcon, { backgroundColor: '#FEF3C7' }]}>
                  <Feather name="briefcase" size={20} color="#D97706" />
                </View>
                <View style={styles.roleCardContent}>
                  <Text style={[styles.roleTitle, userType === 'vendor' && { color: '#111827' }]}>
                    Offer my services
                  </Text>
                  <Text style={styles.roleDesc}>
                    List your business, reach your community
                  </Text>
                </View>
                {userType === 'vendor' && (
                  <View style={[styles.roleCheckMark, { backgroundColor: '#D97706' }]}>
                    <Feather name="check" size={14} color="#FFF" />
                  </View>
                )}
              </View>
            </Pressable>
          </View>

          <Text style={styles.interestsHeading}>{"What topics matter to you?"}</Text>
          <Text style={styles.interestsSubheading}>{"Select all that apply — this shapes your feed and recommendations"}</Text>

          {INTEREST_GROUPS.map(group => {
            const groupTopics = SERVICE_CATEGORIES.filter(c => c.group === group.label);
            const isExpanded = expandedInterestGroups.includes(group.label);
            const selectedCount = groupTopics.filter(t => selectedInterests.includes(t.name)).length;
            return (
              <View key={group.label} style={styles.interestGroupCard}>
                <Pressable style={styles.interestGroupHeader} onPress={() => toggleInterestGroup(group.label)}>
                  <View style={[styles.interestGroupDot, { backgroundColor: group.color }]} />
                  <View style={styles.interestGroupInfo}>
                    <Text style={styles.interestGroupName}>{group.label}</Text>
                    {selectedCount > 0 && (
                      <View style={[styles.interestGroupBadge, { backgroundColor: group.color + '18' }]}>
                        <Text style={[styles.interestGroupBadgeText, { color: group.color }]}>{selectedCount}</Text>
                      </View>
                    )}
                  </View>
                  <Feather name={isExpanded ? 'chevron-up' : 'chevron-down'} size={18} color="#9CA3AF" />
                </Pressable>
                {isExpanded && (
                  <View style={styles.interestGroupPills}>
                    {groupTopics.map(cat => {
                      const isSelected = selectedInterests.includes(cat.name);
                      return (
                        <Pressable
                          key={cat.id}
                          style={[
                            styles.interestPill,
                            isSelected && { backgroundColor: group.color + '12', borderColor: group.color },
                          ]}
                          onPress={() => toggleInterest(cat.name)}
                        >
                          <Feather name={cat.icon as any} size={13} color={isSelected ? group.color : '#9CA3AF'} />
                          <Text style={[
                            styles.interestPillText,
                            isSelected && { color: group.color, fontFamily: 'Inter_600SemiBold' },
                          ]}>{cat.name}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })}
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
    paddingVertical: 6,
  },
  scrollBody: {
    flex: 1,
    paddingHorizontal: 24,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.primary + '08',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 24,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
    lineHeight: 20,
  },
  fieldLabel: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#111827',
    marginBottom: 4,
  },
  required: {
    color: Colors.primary,
  },
  fieldHint: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
    marginBottom: 10,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 50,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 10,
  },
  dropdownSelected: {
    borderColor: Colors.primary + '60',
  },
  dropdownText: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
  },
  dropdownTextFilled: {
    color: Colors.primary,
    fontFamily: 'Inter_500Medium',
  },
  textInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 50,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 10,
  },
  textInputField: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: '#111827',
  },
  dialectHelpText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
    marginTop: 6,
    marginLeft: 2,
  },
  selectedTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  selectedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Colors.primary + '10',
    borderRadius: 20,
  },
  selectedTagText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  iconCircle: {
    marginBottom: 16,
  },
  iconGradient: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headline: {
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    color: '#111827',
    lineHeight: 36,
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  subline: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
    lineHeight: 22,
    marginBottom: 24,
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
    gap: 10,
    marginBottom: 28,
  },
  roleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  roleCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '04',
  },
  roleCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  roleIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleCardContent: {
    flex: 1,
  },
  roleTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#374151',
    marginBottom: 2,
  },
  roleDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
  },
  roleCheckMark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  interestsHeading: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#111827',
    marginBottom: 4,
  },
  interestsSubheading: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
    marginBottom: 14,
  },
  interestGroupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    overflow: 'hidden',
  },
  interestGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  interestGroupDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  interestGroupInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  interestGroupName: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#111827',
  },
  interestGroupBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  interestGroupBadgeText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  interestGroupPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  interestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  interestPillText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: '#6B7280',
  },
  ctaContainer: {
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  ctaButton: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaDisabled: {
    backgroundColor: '#D1D5DB',
  },
  ctaText: {
    fontSize: 16,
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
