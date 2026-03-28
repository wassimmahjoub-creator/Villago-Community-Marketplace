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
import { useTheme } from '@/lib/theme';

interface CommunityItem {
  id: string;
  name: string;
  type: string;
  color: string;
  icon: string;
}

export default function EditProfileScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { currentUser, refreshUser } = useApp();
  const { showToast } = useToast();

  const [name, setName] = useState(currentUser?.name || '');
  const [countryOfOrigin, setCountryOfOrigin] = useState(currentUser?.countryOfOrigin || '');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(currentUser?.languages || []);
  const [selectedInterests, setSelectedInterests] = useState<string[]>(currentUser?.interests || []);
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [selectedCommunities, setSelectedCommunities] = useState<string[]>(
    currentUser?.communities?.map(c => c.id) || []
  );
  const [primaryCommunity, setPrimaryCommunity] = useState<string | null>(
    currentUser?.communities?.find(c => c.isPrimary)?.id || null
  );
  const [expandedSections, setExpandedSections] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingCommunities, setIsLoadingCommunities] = useState(true);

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
      console.error('Failed to fetch communities');
    } finally {
      setIsLoadingCommunities(false);
    }
  };

  const profileFields = [
    { key: 'name', filled: !!name },
    { key: 'country', filled: !!countryOfOrigin },
    { key: 'communities', filled: selectedCommunities.length > 0 },
    { key: 'languages', filled: selectedLanguages.length > 0 },
    { key: 'interests', filled: selectedInterests.length > 0 },
  ];
  const completeness = Math.round((profileFields.filter(f => f.filled).length / profileFields.length) * 100);

  const toggleSection = (section: string) => {
    setExpandedSections(prev =>
      prev.includes(section) ? prev.filter(s => s !== section) : [...prev, section]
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

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await apiRequest('PUT', '/api/user/profile', {
        name,
        countryOfOrigin,
        languages: selectedLanguages,
        interests: selectedInterests,
      });

      if (selectedCommunities.length > 0) {
        await apiRequest('POST', '/api/user/communities', {
          communityIds: selectedCommunities,
          primaryId: primaryCommunity,
        });
      } else {
        const origCommunities = currentUser?.communities || [];
        if (origCommunities.length > 0) {
          await apiRequest('POST', '/api/user/communities', {
            communityIds: [origCommunities[0].id],
            primaryId: origCommunities[0].id,
          });
        }
      }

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

  const interestCategories = SERVICE_CATEGORIES.filter(c => c.name !== 'More');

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
          width: `${completeness}%`,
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
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Name</Text>
          <TextInput
            style={[styles.textInput, { color: theme.text, borderColor: theme.border }]}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={theme.textTertiary}
          />
        </View>

        <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Pressable style={styles.sectionHeader} onPress={() => toggleSection('country')}>
            <View style={styles.sectionHeaderLeft}>
              <Feather name="map-pin" size={18} color={Colors.primary} />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Country of Origin</Text>
            </View>
            {countryOfOrigin ? (
              <Text style={[styles.sectionValue, { color: theme.textSecondary }]}>{countryOfOrigin}</Text>
            ) : (
              <Feather name="chevron-down" size={18} color={theme.textTertiary} />
            )}
          </Pressable>
          {expandedSections.includes('country') && (
            <View style={styles.sectionContent}>
              <TextInput
                style={[styles.textInput, { color: theme.text, borderColor: theme.border }]}
                value={countryOfOrigin}
                onChangeText={setCountryOfOrigin}
                placeholder="Enter your country of origin"
                placeholderTextColor={theme.textTertiary}
              />
            </View>
          )}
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
          {expandedSections.includes('communities') && !isLoadingCommunities && (
            <View style={styles.sectionContent}>
              {COMMUNITY_GROUPS.map(group => {
                const groupCommunities = communities.filter(c => c.type === group.type);
                if (groupCommunities.length === 0) return null;
                return (
                  <View key={group.type} style={styles.editGroupSection}>
                    <Text style={[styles.editGroupLabel, { color: group.color }]}>{group.label}</Text>
                    <View style={styles.editGroupPills}>
                      {groupCommunities.map(c => {
                        const isSelected = selectedCommunities.includes(c.id);
                        return (
                          <Pressable
                            key={c.id}
                            style={[
                              styles.editPill,
                              { borderColor: theme.border },
                              isSelected && { backgroundColor: group.color + '12', borderColor: group.color + '40' },
                            ]}
                            onPress={() => toggleCommunity(c.id)}
                          >
                            <Text style={[
                              styles.editPillText,
                              { color: theme.textSecondary },
                              isSelected && { color: group.color, fontFamily: 'Inter_600SemiBold' },
                            ]}>
                              {c.name}
                            </Text>
                            {isSelected && (
                              <Feather name="check" size={12} color={group.color} />
                            )}
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Pressable style={styles.sectionHeader} onPress={() => toggleSection('languages')}>
            <View style={styles.sectionHeaderLeft}>
              <Feather name="message-circle" size={18} color="#3B82F6" />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Languages</Text>
            </View>
            <View style={styles.sectionHeaderRight}>
              {selectedLanguages.length > 0 && (
                <View style={[styles.countBadge, { backgroundColor: '#3B82F6' + '18' }]}>
                  <Text style={[styles.countBadgeText, { color: '#3B82F6' }]}>{selectedLanguages.length}</Text>
                </View>
              )}
              <Feather
                name={expandedSections.includes('languages') ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={theme.textTertiary}
              />
            </View>
          </Pressable>
          {expandedSections.includes('languages') && (
            <View style={styles.sectionContent}>
              <View style={styles.editGroupPills}>
                {COMMON_LANGUAGES.map(lang => {
                  const isSelected = selectedLanguages.includes(lang);
                  return (
                    <Pressable
                      key={lang}
                      style={[
                        styles.editPill,
                        { borderColor: theme.border },
                        isSelected && { backgroundColor: '#EFF6FF', borderColor: '#3B82F6' + '40' },
                      ]}
                      onPress={() => toggleLanguage(lang)}
                    >
                      <Text style={[
                        styles.editPillText,
                        { color: theme.textSecondary },
                        isSelected && { color: '#3B82F6', fontFamily: 'Inter_600SemiBold' },
                      ]}>
                        {lang}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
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
              <View style={styles.editGroupPills}>
                {interestCategories.map(cat => {
                  const isSelected = selectedInterests.includes(cat.name);
                  return (
                    <Pressable
                      key={cat.id}
                      style={[
                        styles.editPill,
                        { borderColor: theme.border },
                        isSelected && { backgroundColor: cat.color + '12', borderColor: cat.color + '40' },
                      ]}
                      onPress={() => toggleInterest(cat.name)}
                    >
                      <Feather name={cat.icon as any} size={14} color={isSelected ? cat.color : theme.textTertiary} />
                      <Text style={[
                        styles.editPillText,
                        { color: theme.textSecondary },
                        isSelected && { color: cat.color, fontFamily: 'Inter_600SemiBold' },
                      ]}>
                        {cat.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </View>
      </ScrollView>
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
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  sectionValue: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  sectionContent: {
    marginTop: 14,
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
});
