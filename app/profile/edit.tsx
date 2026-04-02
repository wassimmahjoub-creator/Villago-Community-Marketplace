import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { apiRequest } from '@/lib/query-client';
import { useApp } from '@/lib/store';
import { useToast } from '@/components/Toast';
import Colors from '@/constants/colors';
import { SERVICE_CATEGORIES, INTEREST_GROUPS, COUNTRIES, type CommunityVisibility } from '@/lib/data';
import { Modal } from 'react-native';
import { useTheme } from '@/lib/theme';
import CommunitySelector from '@/components/CommunitySelector';

interface CommunityItem {
  id: string;
  name: string;
  type: string;
  color: string;
  icon: string;
  parentId?: string | null;
}

export default function EditProfileScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { currentUser, refreshUser, logout } = useApp();
  const { showToast } = useToast();

  const vp = currentUser?.vendorProfile;
  const [name, setName] = useState(currentUser?.name || vp?.businessName || '');
  const [countryOfOrigin, setCountryOfOrigin] = useState(currentUser?.countryOfOrigin || vp?.countryOfOrigin || '');
  const [cityOfOrigin, setCityOfOrigin] = useState(currentUser?.cityOfOrigin || vp?.cityOfOrigin || '');
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(currentUser?.interests || []);
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [selectedCommunities, setSelectedCommunities] = useState<string[]>(
    currentUser?.communities?.map(c => c.id) || []
  );
  const [primaryCommunity, setPrimaryCommunity] = useState<string | null>(
    currentUser?.communities?.find(c => c.isPrimary)?.id || null
  );
  const [visibilityMap, setVisibilityMap] = useState<Record<string, CommunityVisibility>>(() => {
    const map: Record<string, CommunityVisibility> = {};
    currentUser?.communities?.forEach((c: any) => { if (c.visibility) map[c.id] = c.visibility; });
    return map;
  });
  const [expandedSections, setExpandedSections] = useState<string[]>([]);
  const [expandedInterestGroups, setExpandedInterestGroups] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoadingCommunities, setIsLoadingCommunities] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  useEffect(() => {
    fetchCommunities();
  }, []);

  const fetchCommunities = async () => {
    try {
      const res = await apiRequest('GET', '/api/communities');
      const data = await res.json();
      setCommunities(data.communities);
    } catch {
      showToast('Failed to load communities', 'error');
    } finally {
      setIsLoadingCommunities(false);
    }
  };

  const profileFields = [
    { key: 'name', filled: !!name },
    { key: 'country', filled: !!countryOfOrigin },
    { key: 'communities', filled: selectedCommunities.length > 0 },
    { key: 'interests', filled: selectedInterests.length > 0 },
  ];
  const completeness = Math.round((profileFields.filter(f => f.filled).length / profileFields.length) * 100);

  const toggleSection = (section: string) => {
    setExpandedSections(prev =>
      prev.includes(section) ? prev.filter(s => s !== section) : [...prev, section]
    );
  };

  const toggleInterestGroup = (groupLabel: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setExpandedInterestGroups(prev =>
      prev.includes(groupLabel) ? prev.filter(g => g !== groupLabel) : [...prev, groupLabel]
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

  const toggleInterest = (catName: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setSelectedInterests(prev =>
      prev.includes(catName) ? prev.filter(i => i !== catName) : [...prev, catName]
    );
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const langCommunities = communities.filter(c => selectedCommunities.includes(c.id) && c.type === 'language');
      const derivedLanguages = langCommunities.filter(c => !c.parentId).map(c => c.name);
      const derivedDialects = langCommunities.filter(c => c.parentId).map(c => c.name);

      await apiRequest('PUT', '/api/user/profile', {
        name,
        countryOfOrigin,
        cityOfOrigin: cityOfOrigin.trim() || null,
        languages: derivedLanguages,
        dialects: derivedDialects,
        interests: selectedInterests,
      });

      const effectivePrimary = primaryCommunity && selectedCommunities.includes(primaryCommunity)
        ? primaryCommunity
        : selectedCommunities[0] || null;
      await apiRequest('POST', '/api/user/communities', {
        communityIds: selectedCommunities,
        primaryId: effectivePrimary,
        visibilityMap,
      });

      await refreshUser();
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Profile updated', 'success');
      router.back();
    } catch {
      showToast('Failed to save changes', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await apiRequest('DELETE', '/api/user/account');
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      await logout();
      showToast('Account deleted', 'success');
      router.replace('/welcome');
    } catch {
      showToast('Failed to delete account', 'error');
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const confirmDeleteAccount = () => {
    if (Platform.OS === 'web') {
      setShowDeleteConfirm(true);
    } else {
      Alert.alert(
        'Delete Account',
        'This will permanently delete your account and all your data. This action cannot be undone.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: handleDeleteAccount },
        ],
      );
    }
  };

  const renderCompletenessBar = () => (
    <View style={[styles.completenessCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.completenessHeader}>
        <Text style={[styles.completenessTitle, { color: theme.text }]}>Profile Completeness</Text>
        <Text style={[styles.completenessPercent, { color: completeness === 100 ? Colors.success : Colors.primary }]}>
          {completeness}%
        </Text>
      </View>
      <View style={[styles.completenessTrack, { backgroundColor: theme.borderLight }]}>
        <View style={[styles.completenessFill, {
          width: `${completeness}%` as any,
          backgroundColor: completeness === 100 ? Colors.success : Colors.primary,
        }]} />
      </View>
      {completeness < 100 && (
        <Text style={[styles.completenessHint, { color: theme.textTertiary }]}>
          Complete your profile to get better community matches
        </Text>
      )}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.background }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <Feather name="arrow-left" size={22} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Edit Profile</Text>
        <Pressable
          onPress={handleSave}
          disabled={isSaving}
          style={[styles.saveBtn, isSaving && { opacity: 0.5 }]}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color={Colors.primary} />
          ) : (
            <Text style={styles.saveBtnText}>Save</Text>
          )}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {renderCompletenessBar()}

        <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>About You</Text>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Name</Text>
          <TextInput
            style={[styles.textInput, { color: theme.text, borderColor: theme.border }]}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={theme.textTertiary}
          />
          <Text style={[styles.fieldLabel, { color: theme.textSecondary, marginTop: 14 }]}>Country of origin</Text>
          <Pressable
            style={[styles.textInput, styles.pickerField, { borderColor: theme.border }]}
            onPress={() => { setCountrySearch(''); setShowCountryPicker(true); }}
          >
            <Text style={{ color: countryOfOrigin ? theme.text : theme.textTertiary, fontSize: 15, fontFamily: 'Inter_400Regular', flex: 1 }}>
              {countryOfOrigin || 'Select country of origin'}
            </Text>
            <Feather name="chevron-down" size={18} color={theme.textTertiary} />
          </Pressable>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary, marginTop: 14 }]}>City / Region</Text>
          <TextInput
            style={[styles.textInput, { color: theme.text, borderColor: theme.border }]}
            value={cityOfOrigin}
            onChangeText={setCityOfOrigin}
            placeholder="e.g., Lagos, Casablanca..."
            placeholderTextColor={theme.textTertiary}
          />
        </View>

        <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Pressable style={styles.sectionHeader} onPress={() => toggleSection('communities')}>
            <View style={styles.sectionHeaderLeft}>
              <Feather name="users" size={18} color="#A855F7" />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Communities</Text>
            </View>
            <View style={styles.sectionHeaderRight}>
              {selectedCommunities.length > 0 && (
                <View style={[styles.countBadge, { backgroundColor: '#A855F7' + '18' }]}>
                  <Text style={[styles.countBadgeText, { color: '#A855F7' }]}>{selectedCommunities.length}</Text>
                </View>
              )}
              <Feather
                name={expandedSections.includes('communities') ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={theme.textTertiary}
              />
            </View>
          </Pressable>
          {expandedSections.includes('communities') && (
            <View style={styles.sectionContent}>
              <CommunitySelector
                communities={communities}
                isLoading={isLoadingCommunities}
                selectedIds={selectedCommunities}
                visibilityMap={visibilityMap}
                primaryId={primaryCommunity}
                onToggle={toggleCommunity}
                onSetPrimary={(id) => setPrimaryCommunity(id)}
                onSetVisibility={(id, vis) => setVisibilityMap(prev => ({ ...prev, [id]: vis }))}
                onClearAll={() => { setSelectedCommunities([]); setPrimaryCommunity(null); setVisibilityMap({}); }}
                showPrivacyControls={true}
                userCountry={countryOfOrigin}
              />
            </View>
          )}
        </View>

        <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Pressable style={styles.sectionHeader} onPress={() => toggleSection('interests')}>
            <View style={styles.sectionHeaderLeft}>
              <Feather name="compass" size={18} color={Colors.primary} />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Service Interests</Text>
            </View>
            <View style={styles.sectionHeaderRight}>
              {selectedInterests.length > 0 && (
                <View style={[styles.countBadge, { backgroundColor: Colors.primary + '18' }]}>
                  <Text style={[styles.countBadgeText, { color: Colors.primary }]}>{selectedInterests.length}</Text>
                </View>
              )}
              <Feather
                name={expandedSections.includes('interests') ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={theme.textTertiary}
              />
            </View>
          </Pressable>
          {expandedSections.includes('interests') && (
            <View style={styles.sectionContent}>
              {INTEREST_GROUPS.map(group => {
                const groupTopics = SERVICE_CATEGORIES.filter(c => c.group === group.label);
                const isGroupExpanded = expandedInterestGroups.includes(group.label);
                const selectedCount = groupTopics.filter(t => selectedInterests.includes(t.name)).length;
                return (
                  <View key={group.label} style={[styles.interestGroupCard, { borderColor: theme.border }]}>
                    <Pressable style={styles.interestGroupHeader} onPress={() => toggleInterestGroup(group.label)}>
                      <View style={[styles.interestGroupDot, { backgroundColor: group.color }]} />
                      <View style={styles.interestGroupInfo}>
                        <Text style={[styles.interestGroupName, { color: theme.text }]}>{group.label}</Text>
                        {selectedCount > 0 && (
                          <View style={[styles.countBadge, { backgroundColor: group.color + '18' }]}>
                            <Text style={[styles.countBadgeText, { color: group.color }]}>{selectedCount}</Text>
                          </View>
                        )}
                      </View>
                      <Feather name={isGroupExpanded ? 'chevron-up' : 'chevron-down'} size={16} color={theme.textTertiary} />
                    </Pressable>
                    {isGroupExpanded && (
                      <View style={[styles.editGroupPills, { paddingHorizontal: 12, paddingBottom: 10 }]}>
                        {groupTopics.map(cat => {
                          const isSelected = selectedInterests.includes(cat.name);
                          return (
                            <Pressable
                              key={cat.id}
                              style={[
                                styles.editPill,
                                { borderColor: theme.border },
                                isSelected && { backgroundColor: group.color + '12', borderColor: group.color + '40' },
                              ]}
                              onPress={() => toggleInterest(cat.name)}
                            >
                              <Feather name={cat.icon as any} size={13} color={isSelected ? group.color : theme.textTertiary} />
                              <Text style={[
                                styles.editPillText,
                                { color: theme.textSecondary },
                                isSelected && { color: group.color, fontFamily: 'Inter_600SemiBold' },
                              ]}>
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
          )}
        </View>

        <View style={[styles.dangerSection, { borderColor: '#FEE2E2' }]}>
          <View style={styles.dangerHeader}>
            <Feather name="alert-triangle" size={18} color="#EF4444" />
            <Text style={styles.dangerTitle}>Danger Zone</Text>
          </View>
          <Text style={styles.dangerDesc}>
            Deleting your account is permanent. All your data, communities, and conversations will be removed.
          </Text>
          {showDeleteConfirm ? (
            <View style={styles.deleteConfirmRow}>
              <Pressable
                style={styles.deleteConfirmCancel}
                onPress={() => setShowDeleteConfirm(false)}
              >
                <Text style={styles.deleteConfirmCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.deleteConfirmBtn}
                onPress={handleDeleteAccount}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.deleteConfirmBtnText}>Yes, Delete</Text>
                )}
              </Pressable>
            </View>
          ) : (
            <Pressable style={styles.deleteBtn} onPress={confirmDeleteAccount}>
              <Feather name="trash-2" size={16} color="#EF4444" />
              <Text style={styles.deleteBtnText}>Delete my account</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      <Modal visible={showCountryPicker} animationType="slide" transparent onRequestClose={() => setShowCountryPicker(false)}>
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setShowCountryPicker(false)} />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalSearchBar}>
              <Feather name="search" size={18} color="#9CA3AF" />
              <TextInput
                style={styles.modalSearchInput}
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
            <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {COUNTRIES.filter(c => c.toLowerCase().includes(countrySearch.toLowerCase())).map(country => {
                const isSelected = countryOfOrigin === country;
                return (
                  <Pressable
                    key={country}
                    style={[styles.modalItem, isSelected && styles.modalItemSelected]}
                    onPress={() => {
                      setCountryOfOrigin(country);
                      if (Platform.OS !== 'web') Haptics.selectionAsync();
                      setShowCountryPicker(false);
                    }}
                  >
                    <Text style={[styles.modalItemText, isSelected && styles.modalItemTextSelected]}>
                      {country}
                    </Text>
                    {isSelected && <Feather name="check" size={18} color={Colors.primary} />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.primary + '12',
  },
  saveBtnText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  completenessCard: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  completenessHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  completenessTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  completenessPercent: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
  },
  completenessTrack: {
    height: 6,
    borderRadius: 3,
  },
  completenessFill: {
    height: 6,
    borderRadius: 3,
  },
  completenessHint: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 8,
  },
  section: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    justifyContent: 'flex-end',
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
  },
  sectionValue: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    maxWidth: 150,
  },
  sectionContent: {
    marginTop: 14,
  },
  fieldLabel: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    marginBottom: 6,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countBadgeText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  textInput: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  editGroupSection: {
    marginBottom: 14,
  },
  editGroupLabel: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 8,
  },
  editGroupPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  editPillText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  dialectInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  dialectInputField: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
  dialectAddBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: Colors.primary + '12',
  },
  interestGroupCard: {
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    overflow: 'hidden',
  },
  interestGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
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
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  dangerSection: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 24,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    backgroundColor: '#FEF2F2',
  },
  dangerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  dangerTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#EF4444',
  },
  dangerDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#991B1B',
    lineHeight: 19,
    marginBottom: 14,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EF4444',
    backgroundColor: '#FFFFFF',
  },
  deleteBtnText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#EF4444',
  },
  deleteConfirmRow: {
    flexDirection: 'row',
    gap: 10,
  },
  deleteConfirmCancel: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  deleteConfirmCancelText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#6B7280',
  },
  deleteConfirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#EF4444',
  },
  deleteConfirmBtnText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
  pickerField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    paddingTop: 12,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    marginHorizontal: 16,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 8,
    gap: 8,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: '#111827',
  },
  modalList: {
    paddingHorizontal: 16,
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F3F4F6',
  },
  modalItemSelected: {
    backgroundColor: Colors.primary + '08',
  },
  modalItemText: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: '#374151',
  },
  modalItemTextSelected: {
    color: Colors.primary,
    fontFamily: 'Inter_600SemiBold',
  },
});
