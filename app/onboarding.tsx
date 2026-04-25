import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Platform,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Animated as RNAnimated,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { apiRequest } from '@/lib/query-client';
import { useApp } from '@/lib/store';
import { useToast } from '@/components/Toast';
import Colors from '@/constants/colors';
import { SERVICE_CATEGORIES, INTEREST_GROUPS, COUNTRIES, type CommunityVisibility } from '@/lib/data';
import CommunitySelector from '@/components/CommunitySelector';

const TOTAL_STEPS = 4;
const PRIMARY = '#1877F2';

interface CommunityItem {
  id: string;
  name: string;
  type: string;
  color: string;
  icon: string;
  parentId?: string | null;
}

// ─── Shared header ────────────────────────────────────────────────────────────
function StepHeader({
  step,
  total,
  onBack,
}: {
  step: number;
  total: number;
  onBack?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  return (
    <View style={[hdrStyles.row, { paddingTop: insets.top + webTopInset + 12 }]}>
      {onBack ? (
        <Pressable onPress={onBack} style={hdrStyles.backBtn} hitSlop={12}>
          <Feather name="arrow-left" size={22} color="#111827" />
        </Pressable>
      ) : (
        <View style={{ width: 40 }} />
      )}
      <View style={hdrStyles.dots}>
        {Array.from({ length: total }).map((_, i) => (
          <RNAnimated.View
            key={i}
            style={[
              hdrStyles.dot,
              {
                width: i === step - 1 ? 24 : 8,
                backgroundColor: i < step ? PRIMARY : '#E5E7EB',
              },
            ]}
          />
        ))}
      </View>
      <View style={{ width: 40 }} />
    </View>
  );
}

const hdrStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
});

// ─── CTA Button ───────────────────────────────────────────────────────────────
function CTAButton({
  label,
  onPress,
  disabled,
  loading,
  paddingBottom,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  paddingBottom: number;
}) {
  return (
    <View style={[ctaStyles.wrap, { paddingBottom }]}>
      <Pressable
        style={({ pressed }) => [
          ctaStyles.btn,
          disabled && ctaStyles.disabled,
          pressed && !disabled && { opacity: 0.92 },
        ]}
        onPress={onPress}
        disabled={disabled || loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <>
            <Text style={[ctaStyles.text, disabled && { opacity: 0.6 }]}>{label}</Text>
            <Feather name="arrow-right" size={18} color="#FFF" style={disabled ? { opacity: 0.6 } : undefined} />
          </>
        )}
      </Pressable>
    </View>
  );
}

const ctaStyles = StyleSheet.create({
  wrap: { paddingHorizontal: 24, paddingTop: 12 },
  btn: {
    backgroundColor: PRIMARY,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: PRIMARY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  disabled: { backgroundColor: '#D1D5DB', shadowOpacity: 0 },
  text: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#FFF' },
});

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { currentUser, refreshUser } = useApp();
  const { showToast } = useToast();
  const ctaBottom = insets.bottom + (Platform.OS === 'web' ? 34 : 20);

  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Step 1: Photo
  const [localPhoto, setLocalPhoto] = useState<string | null>(currentUser?.avatarUrl || null);

  // Step 2: Country
  const [countryOfOrigin, setCountryOfOrigin] = useState(currentUser?.countryOfOrigin || '');
  const [cityOfOrigin, setCityOfOrigin] = useState(currentUser?.cityOfOrigin || '');
  const [countrySearch, setCountrySearch] = useState('');
  const [showCountryPicker, setShowCountryPicker] = useState(false);

  // Step 3: Communities
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [selectedCommunities, setSelectedCommunities] = useState<string[]>([]);
  const [primaryCommunity, setPrimaryCommunity] = useState<string | null>(null);
  const [visibilityMap, setVisibilityMap] = useState<Record<string, CommunityVisibility>>({});
  const [isLoadingCommunities, setIsLoadingCommunities] = useState(true);

  // Step 4: Role
  const [userType, setUserType] = useState<'seeker' | 'vendor' | null>(null);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [expandedInterestGroups, setExpandedInterestGroups] = useState<string[]>(['Settling In']);

  const filteredCountries = COUNTRIES.filter(c =>
    c.toLowerCase().includes(countrySearch.toLowerCase())
  );

  useEffect(() => {
    (async () => {
      try {
        const res = await apiRequest('GET', '/api/communities');
        const data = await res.json();
        setCommunities(data.communities || []);
      } catch {}
      setIsLoadingCommunities(false);
    })();
  }, []);

  // ── Step 1 handlers (Photo) ─────────────────────────────────────────────
  const pickPhoto = async () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { showToast('Permission required to pick a photo', 'error'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setLocalPhoto(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    if (Platform.OS === 'web') { pickPhoto(); return; }
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { showToast('Camera permission required', 'error'); return; }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setLocalPhoto(result.assets[0].uri);
    }
  };

  const handleStep1Next = async () => {
    setStep(2);
  };

  // ── Step 2 handlers (Country) ────────────────────────────────────────────
  const handleStep2Next = async () => {
    if (!countryOfOrigin) return;
    setIsSubmitting(true);
    try {
      await apiRequest('PUT', '/api/user/profile', {
        countryOfOrigin,
        cityOfOrigin: cityOfOrigin || undefined,
      });
      setStep(3);
    } catch {
      showToast('Failed to save', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Step 3 handlers (Communities) ────────────────────────────────────────
  const toggleCommunity = (id: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSelectedCommunities(prev => {
      if (prev.includes(id)) {
        const rest = prev.filter(c => c !== id);
        if (primaryCommunity === id) setPrimaryCommunity(rest[0] || null);
        return rest;
      }
      if (prev.length >= 10) return prev;
      if (prev.length === 0) setPrimaryCommunity(id);
      return [...prev, id];
    });
  };

  const handleStep3Next = async () => {
    setIsSubmitting(true);
    try {
      if (selectedCommunities.length > 0) {
        await apiRequest('POST', '/api/user/communities', {
          communityIds: selectedCommunities,
          primaryId: primaryCommunity,
          visibilityMap,
        });
        const langCommunities = communities.filter(c => selectedCommunities.includes(c.id) && c.type === 'language');
        const langs = langCommunities.filter(c => !c.parentId).map(c => c.name);
        const dialects = langCommunities.filter(c => c.parentId).map(c => c.name);
        if (langs.length > 0 || dialects.length > 0) {
          await apiRequest('PUT', '/api/user/profile', { languages: langs, dialects });
        }
      }
      setStep(4);
    } catch {
      showToast('Failed to save communities', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Step 4 handlers (Role) ────────────────────────────────────────────────
  const toggleInterest = (name: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSelectedInterests(prev => prev.includes(name) ? prev.filter(i => i !== name) : [...prev, name]);
  };

  const handleComplete = async () => {
    if (!userType) return;
    setIsSubmitting(true);
    try {
      await apiRequest('PUT', '/api/user/profile', { interests: selectedInterests });
      await apiRequest('PUT', '/api/user/type', { type: userType });
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await refreshUser();
      showToast('Welcome to VillaGo! 🎉', 'success');
      router.replace(userType === 'vendor' ? '/vendor/setup' : '/(tabs)');
    } catch {
      showToast('Something went wrong', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ─── Country picker modal ─────────────────────────────────────────────────
  const CountryPicker = () => (
    <Modal visible={showCountryPicker} animationType="slide" transparent onRequestClose={() => setShowCountryPicker(false)}>
      <View style={modalStyles.overlay}>
        <Pressable style={modalStyles.backdrop} onPress={() => setShowCountryPicker(false)} />
        <View style={[modalStyles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={modalStyles.handle} />
          <Text style={modalStyles.sheetTitle}>Country of origin</Text>
          <View style={modalStyles.searchBar}>
            <Feather name="search" size={18} color="#9CA3AF" />
            <TextInput
              style={modalStyles.searchInput}
              placeholder="Search countries..."
              placeholderTextColor="#9CA3AF"
              value={countrySearch}
              onChangeText={setCountrySearch}
              autoFocus
            />
            {countrySearch.length > 0 && (
              <Pressable onPress={() => setCountrySearch('')}>
                <Feather name="x" size={18} color="#9CA3AF" />
              </Pressable>
            )}
          </View>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {filteredCountries.map(c => (
              <Pressable
                key={c}
                style={[modalStyles.item, countryOfOrigin === c && modalStyles.itemSelected]}
                onPress={() => {
                  setCountryOfOrigin(c);
                  if (Platform.OS !== 'web') Haptics.selectionAsync();
                  setShowCountryPicker(false);
                }}
              >
                <Text style={[modalStyles.itemText, countryOfOrigin === c && modalStyles.itemTextSelected]}>{c}</Text>
                {countryOfOrigin === c && <Feather name="check" size={18} color={PRIMARY} />}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  // ═══════════════════════ STEP 1: PHOTO ════════════════════════════════════
  if (step === 1) {
    return (
      <View style={s.screen}>
        <StepHeader step={1} total={TOTAL_STEPS} />
        <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={s.stepContent}>
            <Text style={s.headline}>Add your photo</Text>
            <Text style={s.subline}>
              Members with a photo get <Text style={s.highlight}>3× more connections.</Text> You can always update it later.
            </Text>

            <Pressable onPress={pickPhoto} style={s.photoPicker}>
              {localPhoto ? (
                <Image source={{ uri: localPhoto }} style={s.photoPreview} contentFit="cover" />
              ) : (
                <View style={s.photoEmpty}>
                  <View style={s.photoIconRing}>
                    <Feather name="camera" size={32} color={PRIMARY} />
                  </View>
                  <Text style={s.photoEmptyText}>Tap to add photo</Text>
                </View>
              )}
              {localPhoto && (
                <View style={s.photoOverlay}>
                  <Feather name="camera" size={20} color="#FFF" />
                </View>
              )}
            </Pressable>

            <View style={s.photoActions}>
              <Pressable style={[s.photoActionBtn, { backgroundColor: PRIMARY }]} onPress={takePhoto}>
                <Feather name="camera" size={18} color="#FFF" />
                <Text style={s.photoActionTextWhite}>Take selfie</Text>
              </Pressable>
              <Pressable style={[s.photoActionBtn, s.photoActionBtnOutline]} onPress={pickPhoto}>
                <Feather name="image" size={18} color={PRIMARY} />
                <Text style={s.photoActionTextBlue}>Choose from library</Text>
              </Pressable>
            </View>

            <View style={s.trustRow}>
              <Feather name="shield" size={14} color="#22C55E" />
              <Text style={s.trustText}>Your photo is only shared with people you connect with</Text>
            </View>
          </View>
        </ScrollView>
        <CTAButton
          label={localPhoto ? 'Continue' : 'Skip for now'}
          onPress={handleStep1Next}
          paddingBottom={ctaBottom}
        />
      </View>
    );
  }

  // ═══════════════════════ STEP 2: COUNTRY ══════════════════════════════════
  if (step === 2) {
    return (
      <View style={s.screen}>
        <StepHeader step={2} total={TOTAL_STEPS} onBack={() => setStep(1)} />
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={s.stepContent}>
              <View style={s.stepIcon}>
                <Text style={s.stepEmoji}>🌍</Text>
              </View>
              <Text style={s.headline}>Where are you from?</Text>
              <Text style={s.subline}>
                This helps us connect you with communities from your country of origin.
              </Text>

              <Text style={s.fieldLabel}>Country of origin <Text style={s.required}>*</Text></Text>
              <Pressable
                style={[s.picker, countryOfOrigin ? s.pickerFilled : null]}
                onPress={() => setShowCountryPicker(true)}
              >
                <Feather name="globe" size={18} color={countryOfOrigin ? PRIMARY : '#9CA3AF'} />
                <Text style={[s.pickerText, countryOfOrigin ? s.pickerTextFilled : null]}>
                  {countryOfOrigin || 'Select your country'}
                </Text>
                <Feather name="chevron-down" size={18} color="#9CA3AF" />
              </Pressable>

              <Text style={[s.fieldLabel, { marginTop: 20 }]}>City / Region <Text style={s.optional}>(optional)</Text></Text>
              <View style={s.textInput}>
                <Feather name="map-pin" size={16} color="#9CA3AF" />
                <TextInput
                  style={s.textInputField}
                  placeholder="e.g. Casablanca, Lagos, Dakar…"
                  placeholderTextColor="#9CA3AF"
                  value={cityOfOrigin}
                  onChangeText={setCityOfOrigin}
                />
              </View>

              <View style={s.infoBox}>
                <Feather name="info" size={14} color={PRIMARY} />
                <Text style={s.infoText}>
                  Languages and dialects can be selected in the Communities step.
                </Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
        <CTAButton
          label="Continue"
          onPress={handleStep2Next}
          disabled={!countryOfOrigin}
          loading={isSubmitting}
          paddingBottom={ctaBottom}
        />
        <CountryPicker />
      </View>
    );
  }

  // ═══════════════════════ STEP 3: COMMUNITIES ══════════════════════════════
  if (step === 3) {
    return (
      <View style={s.screen}>
        <StepHeader step={3} total={TOTAL_STEPS} onBack={() => setStep(2)} />
        <ScrollView style={s.scroll} contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
          <View style={s.stepContent}>
            <View style={s.stepIcon}>
              <Text style={s.stepEmoji}>👥</Text>
            </View>
            <Text style={s.headline}>Find your people</Text>
            <Text style={s.subline}>
              Pick the communities you identify with. We'll personalise your experience around them.
            </Text>
            {selectedCommunities.length > 0 && (
              <View style={s.selectedBadge}>
                <Feather name="check-circle" size={14} color={PRIMARY} />
                <Text style={s.selectedBadgeText}>{selectedCommunities.length} selected</Text>
              </View>
            )}
          </View>
          <CommunitySelector
            communities={communities}
            isLoading={isLoadingCommunities}
            selectedIds={selectedCommunities}
            visibilityMap={visibilityMap}
            primaryId={primaryCommunity}
            onToggle={toggleCommunity}
            onSetPrimary={id => setPrimaryCommunity(id)}
            onSetVisibility={(id, vis) => setVisibilityMap(prev => ({ ...prev, [id]: vis }))}
            onClearAll={() => { setSelectedCommunities([]); setPrimaryCommunity(null); setVisibilityMap({}); }}
            showPrivacyControls={true}
            isOnboarding={true}
            userCountry={countryOfOrigin}
          />
        </ScrollView>
        <View style={[s.dualCTA, { paddingBottom: ctaBottom }]}>
          <Pressable onPress={() => setStep(4)} style={s.skipBtn}>
            <Text style={s.skipText}>Skip</Text>
          </Pressable>
          <Pressable
            style={[s.continueBtn, selectedCommunities.length === 0 && s.continueBtnDisabled]}
            onPress={handleStep3Next}
            disabled={selectedCommunities.length === 0 || isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <>
                <Text style={s.continueBtnText}>Continue</Text>
                <Feather name="arrow-right" size={18} color="#FFF" />
              </>
            )}
          </Pressable>
        </View>
      </View>
    );
  }

  // ═══════════════════════ STEP 4: ROLE ═════════════════════════════════════
  return (
    <View style={s.screen}>
      <StepHeader step={4} total={TOTAL_STEPS} onBack={() => setStep(3)} />
      <ScrollView style={s.scroll} contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <View style={s.stepContent}>
          <View style={s.stepIcon}>
            <Text style={s.stepEmoji}>🎯</Text>
          </View>
          <Text style={s.headline}>Almost there!</Text>
          <Text style={s.subline}>How would you like to participate in VillaGo?</Text>

          {/* Role cards */}
          <View style={s.roleCards}>
            <Pressable
              style={[s.roleCard, userType === 'seeker' && s.roleCardActive]}
              onPress={() => { if (Platform.OS !== 'web') Haptics.selectionAsync(); setUserType('seeker'); }}
            >
              <View style={[s.roleIconWrap, { backgroundColor: '#DBEAFE' }]}>
                <Feather name="users" size={22} color="#2563EB" />
              </View>
              <View style={s.roleText}>
                <Text style={[s.roleTitle, userType === 'seeker' && { color: '#111827' }]}>
                  I'm looking for services
                </Text>
                <Text style={s.roleDesc}>Find trusted professionals from your community</Text>
              </View>
              <View style={[s.roleCheck, userType === 'seeker' && s.roleCheckActive]}>
                {userType === 'seeker' && <Feather name="check" size={14} color="#FFF" />}
              </View>
            </Pressable>

            <Pressable
              style={[s.roleCard, userType === 'vendor' && s.roleCardActiveVendor]}
              onPress={() => { if (Platform.OS !== 'web') Haptics.selectionAsync(); setUserType('vendor'); }}
            >
              <View style={[s.roleIconWrap, { backgroundColor: '#FEF3C7' }]}>
                <Feather name="briefcase" size={22} color="#D97706" />
              </View>
              <View style={s.roleText}>
                <Text style={[s.roleTitle, userType === 'vendor' && { color: '#111827' }]}>
                  I offer services
                </Text>
                <Text style={s.roleDesc}>List your business and reach diaspora communities</Text>
              </View>
              <View style={[s.roleCheck, userType === 'vendor' && s.roleCheckVendor]}>
                {userType === 'vendor' && <Feather name="check" size={14} color="#FFF" />}
              </View>
            </Pressable>

            {userType === 'vendor' && (
              <View style={s.vendorCTA}>
                <Feather name="star" size={14} color="#D97706" />
                <Text style={s.vendorCTAText}>
                  After setup, choose a plan — from <Text style={{ fontFamily: 'Inter_700Bold' }}>Free</Text> to{' '}
                  <Text style={{ fontFamily: 'Inter_700Bold' }}>£49/mo Pro</Text>. Cancel anytime.
                </Text>
              </View>
            )}
          </View>

          {/* Interests */}
          <Text style={s.interestsHeading}>What topics matter to you?</Text>
          <Text style={s.interestsSub}>Select all that apply — shapes your feed & recommendations</Text>

          {INTEREST_GROUPS.map(group => {
            const topics = SERVICE_CATEGORIES.filter(c => c.group === group.label);
            const isExp = expandedInterestGroups.includes(group.label);
            const selCount = topics.filter(t => selectedInterests.includes(t.name)).length;
            return (
              <View key={group.label} style={s.interestGroup}>
                <Pressable
                  style={s.interestGroupHeader}
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.selectionAsync();
                    setExpandedInterestGroups(prev =>
                      prev.includes(group.label) ? prev.filter(g => g !== group.label) : [...prev, group.label]
                    );
                  }}
                >
                  <View style={[s.interestDot, { backgroundColor: group.color }]} />
                  <Text style={s.interestGroupName}>{group.label}</Text>
                  {selCount > 0 && (
                    <View style={[s.interestCount, { backgroundColor: group.color + '18' }]}>
                      <Text style={[s.interestCountText, { color: group.color }]}>{selCount}</Text>
                    </View>
                  )}
                  <Feather name={isExp ? 'chevron-up' : 'chevron-down'} size={18} color="#9CA3AF" style={{ marginLeft: 'auto' }} />
                </Pressable>
                {isExp && (
                  <View style={s.pills}>
                    {topics.map(cat => {
                      const isSel = selectedInterests.includes(cat.name);
                      return (
                        <Pressable
                          key={cat.id}
                          style={[s.pill, isSel && { backgroundColor: group.color + '12', borderColor: group.color }]}
                          onPress={() => toggleInterest(cat.name)}
                        >
                          <Feather name={cat.icon as any} size={13} color={isSel ? group.color : '#9CA3AF'} />
                          <Text style={[s.pillText, isSel && { color: group.color, fontFamily: 'Inter_600SemiBold' }]}>
                            {cat.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      <CTAButton
        label={userType === 'vendor' ? 'Set up my business →' : 'Enter VillaGo →'}
        onPress={handleComplete}
        disabled={!userType}
        loading={isSubmitting}
        paddingBottom={ctaBottom}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 20 },
  stepContent: { paddingHorizontal: 24, paddingTop: 8 },

  stepIcon: { alignItems: 'flex-start', marginBottom: 12, marginTop: 8 },
  stepEmoji: { fontSize: 40 },

  headline: {
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    color: '#111827',
    lineHeight: 34,
    marginBottom: 8,
  },
  subline: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
    lineHeight: 22,
    marginBottom: 28,
  },
  highlight: {
    fontFamily: 'Inter_600SemiBold',
    color: PRIMARY,
  },

  // Photo step
  photoPicker: {
    alignSelf: 'center',
    width: 160,
    height: 160,
    borderRadius: 80,
    marginBottom: 24,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
    borderWidth: 3,
    borderColor: PRIMARY + '30',
    borderStyle: 'dashed',
  },
  photoPreview: { width: '100%', height: '100%' },
  photoEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  photoIconRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: PRIMARY + '12',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoEmptyText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: '#9CA3AF',
  },
  photoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  photoActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  photoActionBtnOutline: {
    borderWidth: 1.5,
    borderColor: PRIMARY,
  },
  photoActionTextWhite: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#FFF',
  },
  photoActionTextBlue: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: PRIMARY,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDF4',
    padding: 12,
    borderRadius: 12,
  },
  trustText: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: '#374151',
    lineHeight: 17,
  },

  // Country step
  fieldLabel: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#374151',
    marginBottom: 8,
  },
  required: { color: '#EF4444' },
  optional: { color: '#9CA3AF', fontFamily: 'Inter_400Regular' },
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    marginBottom: 4,
  },
  pickerFilled: {
    borderColor: PRIMARY,
    backgroundColor: PRIMARY + '06',
  },
  pickerText: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
  },
  pickerTextFilled: {
    color: '#111827',
    fontFamily: 'Inter_500Medium',
  },
  textInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  textInputField: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: '#111827',
  },
  infoBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: PRIMARY + '08',
    padding: 12,
    borderRadius: 12,
    marginTop: 16,
    alignItems: 'flex-start',
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#374151',
    lineHeight: 18,
  },

  // Communities step
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: PRIMARY + '10',
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  selectedBadgeText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: PRIMARY,
  },
  dualCTA: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  skipBtn: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#6B7280',
  },
  continueBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: PRIMARY,
    borderRadius: 16,
    paddingVertical: 16,
    shadowColor: PRIMARY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  continueBtnDisabled: { backgroundColor: '#D1D5DB', shadowOpacity: 0 },
  continueBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#FFF' },

  // Role step
  roleCards: { gap: 12, marginBottom: 24 },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  roleCardActive: {
    borderColor: PRIMARY,
    backgroundColor: PRIMARY + '06',
  },
  roleCardActiveVendor: {
    borderColor: '#D97706',
    backgroundColor: '#FEF3C7' + '40',
  },
  roleIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  roleText: { flex: 1 },
  roleTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#6B7280',
    marginBottom: 3,
  },
  roleDesc: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
    lineHeight: 17,
  },
  roleCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleCheckActive: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  roleCheckVendor: {
    backgroundColor: '#D97706',
    borderColor: '#D97706',
  },
  vendorCTA: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FEF3C7',
    padding: 14,
    borderRadius: 12,
    marginTop: -4,
  },
  vendorCTAText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#92400E',
    lineHeight: 18,
  },

  // Interests
  interestsHeading: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: '#111827',
    marginBottom: 4,
  },
  interestsSub: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
    marginBottom: 16,
    lineHeight: 18,
  },
  interestGroup: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    backgroundColor: '#FAFAFA',
    marginBottom: 8,
    overflow: 'hidden',
  },
  interestGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  interestDot: { width: 8, height: 8, borderRadius: 4 },
  interestGroupName: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#374151',
  },
  interestCount: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  interestCountText: { fontSize: 11, fontFamily: 'Inter_700Bold' },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 12,
    paddingTop: 0,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  pillText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: '#6B7280',
  },
});

// ─── Modal styles ─────────────────────────────────────────────────────────────
const modalStyles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '75%',
    paddingTop: 12,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
    color: '#111827',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    paddingHorizontal: 14,
    height: 48,
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    gap: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: '#111827',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    marginHorizontal: 8,
    borderRadius: 12,
  },
  itemSelected: { backgroundColor: PRIMARY + '08' },
  itemText: {
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: '#374151',
  },
  itemTextSelected: {
    fontFamily: 'Inter_600SemiBold',
    color: PRIMARY,
  },
});
