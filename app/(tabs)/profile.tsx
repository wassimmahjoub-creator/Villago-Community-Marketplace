import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
} from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import { useToast } from '@/components/Toast';
import Colors from '@/constants/colors';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { currentUser, userType, savedVendors, logout, isAuthenticated } = useApp();
  const { showToast } = useToast();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const [reputation, setReputation] = useState({ reputationScore: 0, bestAnswerCount: 0 });

  useEffect(() => {
    if (isAuthenticated) {
      (async () => {
        try {
          const token = await getAuthToken();
          const res = await globalThis.fetch(new URL('/api/community/reputation', getApiUrl()).toString(), {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) setReputation(await res.json());
        } catch {}
      })();
    }
  }, [isAuthenticated]);

  const communities = currentUser?.communities || [];
  const primaryCommunity = communities.find(c => c.isPrimary);

  const profileFields = [
    { filled: !!currentUser?.name },
    { filled: !!currentUser?.countryOfOrigin },
    { filled: communities.length > 0 },
    { filled: (currentUser?.languages?.length || 0) > 0 },
    { filled: (currentUser?.interests?.length || 0) > 0 },
  ];
  const completeness = Math.round((profileFields.filter(f => f.filled).length / profileFields.length) * 100);

  const menuItems = [
    ...(userType === 'vendor' ? [
      { icon: 'briefcase' as const, label: 'Vendor Profile', route: '/vendor/setup' },
      { icon: 'bar-chart-2' as const, label: 'Vendor Dashboard', route: '/vendor/dashboard' },
      { icon: 'credit-card' as const, label: 'Plans & Pricing', route: '/vendor/pricing' },
    ] : []),
    { icon: 'heart' as const, label: 'Saved Vendors', route: '/(tabs)/saved' },
    { icon: 'gift' as const, label: 'Referral Rewards', route: '/referrals' },
    { icon: 'settings' as const, label: 'Settings', route: null },
    { icon: 'help-circle' as const, label: 'Help & Support', route: null },
  ];

  const handleLogout = async () => {
    await logout();
    showToast('Signed out', 'info');
    router.replace('/welcome');
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.profileHeader, { paddingTop: insets.top + webTopInset + 20 }]}>
          <View style={[styles.avatarContainer, { backgroundColor: Colors.primary + '15' }]}>
            <Feather name="user" size={36} color={Colors.primary} />
          </View>
          <Text style={[styles.userName, { color: theme.text }]}>
            {currentUser?.name || 'VillaGo User'}
          </Text>
          {currentUser?.email && (
            <Text style={[styles.userEmail, { color: theme.textSecondary }]}>
              {currentUser.email}
            </Text>
          )}

          <View style={styles.badgeRow}>
            <View style={styles.typeBadge}>
              <Feather name={userType === 'vendor' ? 'briefcase' : 'search'} size={12} color={Colors.primary} />
              <Text style={styles.typeText}>
                {userType === 'vendor' ? 'Service Provider' : 'Service Seeker'}
              </Text>
            </View>
            {currentUser?.countryOfOrigin && (
              <View style={[styles.typeBadge, { backgroundColor: '#F59E0B' + '12' }]}>
                <Feather name="map-pin" size={12} color="#F59E0B" />
                <Text style={[styles.typeText, { color: '#F59E0B' }]}>{currentUser.countryOfOrigin}</Text>
              </View>
            )}
          </View>

          <Pressable
            style={[styles.editProfileBtn, { borderColor: theme.border }]}
            onPress={() => router.push('/profile/edit')}
          >
            <Feather name="edit-2" size={14} color={Colors.primary} />
            <Text style={styles.editProfileText}>Edit Profile</Text>
          </Pressable>
        </View>

        {completeness < 100 && (
          <Pressable
            style={[styles.completenessCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={() => router.push('/profile/edit')}
          >
            <View style={styles.completenessRow}>
              <Text style={[styles.completenessLabel, { color: theme.text }]}>Profile {completeness}% complete</Text>
              <Feather name="chevron-right" size={16} color={theme.textTertiary} />
            </View>
            <View style={[styles.completenessTrack, { backgroundColor: theme.borderLight }]}>
              <View style={[styles.completenessFill, { width: `${completeness}%` }]} />
            </View>
          </Pressable>
        )}

        <View style={[styles.statsRow, { borderColor: theme.border }]}>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: theme.text }]}>{savedVendors.length}</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Saved</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: theme.text }]}>{communities.length}</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Communities</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
          <View style={styles.statItem}>
            <View style={styles.repStatRow}>
              <Ionicons name="star" size={14} color={reputation.reputationScore >= 10 ? Colors.accent : theme.textSecondary} />
              <Text style={[styles.statNumber, { color: theme.text }]}>{reputation.reputationScore}</Text>
            </View>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Reputation</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: theme.text }]}>{reputation.bestAnswerCount}</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Best Answers</Text>
          </View>
        </View>

        {reputation.reputationScore >= 10 && (
          <View style={[styles.helpfulMemberBanner, { backgroundColor: Colors.accent + '12' }]}>
            <Ionicons name="ribbon" size={18} color={Colors.accent} />
            <View>
              <Text style={[styles.helpfulMemberTitle, { color: Colors.accent }]}>Helpful Member</Text>
              <Text style={[styles.helpfulMemberDesc, { color: theme.textSecondary }]}>Recognized for quality community contributions</Text>
            </View>
          </View>
        )}

        {(currentUser?.languages?.length || 0) > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Languages</Text>
            <View style={styles.tagRow}>
              {currentUser?.languages?.map(lang => (
                <View key={lang} style={[styles.langTag, { backgroundColor: '#3B82F6' + '10', borderColor: '#3B82F6' + '25' }]}>
                  <Feather name="message-circle" size={12} color="#3B82F6" />
                  <Text style={[styles.langTagText, { color: '#3B82F6' }]}>{lang}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {communities.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>My Communities</Text>
            <View style={styles.communityTags}>
              {communities.map(c => (
                <View key={c.id} style={[styles.communityTag, { backgroundColor: c.color + '15', borderColor: c.color + '30' }]}>
                  <Feather name={c.icon as any} size={14} color={c.color} />
                  <Text style={[styles.communityTagText, { color: c.color }]}>{c.name}</Text>
                  {c.isPrimary && (
                    <View style={[styles.primaryDot, { backgroundColor: c.color }]} />
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {(currentUser?.interests?.length || 0) > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Service Interests</Text>
            <View style={styles.tagRow}>
              {currentUser?.interests?.map(interest => (
                <View key={interest} style={[styles.interestTag, { backgroundColor: Colors.primary + '10', borderColor: Colors.primary + '25' }]}>
                  <Feather name="compass" size={12} color={Colors.primary} />
                  <Text style={[styles.interestTagText, { color: Colors.primary }]}>{interest}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={[styles.menuSection, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {menuItems.map((item, index) => (
            <Pressable
              key={item.label}
              style={({ pressed }) => [
                styles.menuItem,
                index < menuItems.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.borderLight },
                pressed && { backgroundColor: theme.surfaceSecondary },
              ]}
              onPress={() => item.route ? router.push(item.route as any) : null}
            >
              <View style={[styles.menuIconBg, { backgroundColor: theme.surfaceSecondary }]}>
                <Feather name={item.icon} size={18} color={theme.textSecondary} />
              </View>
              <Text style={[styles.menuLabel, { color: theme.text }]}>{item.label}</Text>
              <Feather name="chevron-right" size={18} color={theme.textTertiary} />
            </Pressable>
          ))}
        </View>

        {isAuthenticated && (
          <Pressable
            style={[styles.logoutButton, { borderColor: '#EF444430' }]}
            onPress={handleLogout}
          >
            <Feather name="log-out" size={18} color="#EF4444" />
            <Text style={styles.logoutText}>Sign Out</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileHeader: {
    alignItems: 'center',
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  userName: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    marginBottom: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 14,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary + '12',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  typeText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  editProfileText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  completenessCard: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  completenessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  completenessLabel: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  completenessTrack: {
    height: 5,
    borderRadius: 3,
  },
  completenessFill: {
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginBottom: 20,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statNumber: { fontSize: 20, fontFamily: 'Inter_700Bold', marginBottom: 2 },
  statLabel: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  statDivider: { width: 1, height: '100%' },
  section: { paddingHorizontal: 20, marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold', marginBottom: 12 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  langTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  langTagText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  interestTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  interestTagText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  communityTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  communityTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  communityTagText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  primaryDot: { width: 6, height: 6, borderRadius: 3 },
  menuSection: {
    marginHorizontal: 20,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 24,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  menuIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: { flex: 1, fontSize: 15, fontFamily: 'Inter_500Medium' },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  logoutText: { fontSize: 15, fontFamily: 'Inter_500Medium', color: '#EF4444' },
  repStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  helpfulMemberBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  helpfulMemberTitle: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  helpfulMemberDesc: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
});
