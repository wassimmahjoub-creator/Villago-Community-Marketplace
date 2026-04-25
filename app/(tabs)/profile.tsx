import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useApp } from '@/lib/store';
import { useToast } from '@/components/Toast';
import Colors from '@/constants/colors';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

const BLUE = '#1877F2';

const COVER_IMG = 'https://images.unsplash.com/photo-1539635278303-d4002c07eae3?w=800&q=80';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const webTop = Platform.OS === 'web' ? 67 : 0;
  const { currentUser, userType, logout, isAuthenticated } = useApp();
  const { showToast } = useToast();

  const [reputation, setReputation] = useState<{ reputationScore: number; bestAnswerCount: number }>({ reputationScore: 0, bestAnswerCount: 0 });
  const [eventCount, setEventCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) return;
    (async () => {
      try {
        const token = await getAuthToken();
        const base = getApiUrl();
        const headers = { Authorization: `Bearer ${token}` };
        const [repRes, evRes] = await Promise.all([
          fetch(new URL('/api/community/reputation', base).toString(), { headers }),
          fetch(new URL('/api/events/mine', base).toString(), { headers }),
        ]);
        if (repRes.ok) setReputation(await repRes.json());
        if (evRes.ok) { const j = await evRes.json(); setEventCount(j?.events?.length || 0); }
      } catch {}
    })();
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <View style={[s.guestWrap, { paddingTop: insets.top + webTop + 40 }]}>
        <View style={[s.guestIcon, { backgroundColor: BLUE }]}>
          <Text style={s.guestIconText}>V</Text>
        </View>
        <Text style={s.guestTitle}>Join VillaGo</Text>
        <Text style={s.guestSub}>Connect with your diaspora community, find trusted professionals, and attend cultural events.</Text>
        <Pressable style={[s.guestBtn, { backgroundColor: BLUE }]} onPress={() => router.push('/auth/register')}>
          <Text style={s.guestBtnText}>Create free account</Text>
        </Pressable>
        <Pressable style={[s.guestBtnOutline, { borderColor: BLUE }]} onPress={() => router.push('/auth/login')}>
          <Text style={[s.guestBtnOutlineText, { color: BLUE }]}>Sign in</Text>
        </Pressable>
      </View>
    );
  }

  const communities = currentUser?.communities || [];
  const name = currentUser?.name || 'VillaGo Member';
  const avatarUrl = currentUser?.avatarUrl;
  const origin = currentUser?.countryOfOrigin || currentUser?.cityOfOrigin;
  const profileFields = [
    !!currentUser?.name,
    !!currentUser?.countryOfOrigin,
    communities.length > 0,
    (currentUser?.languages?.length || 0) > 0,
    (currentUser?.interests?.length || 0) > 0,
  ];
  const completeness = Math.round((profileFields.filter(Boolean).length / profileFields.length) * 100);

  const menuItems = [
    ...(userType === 'vendor' ? [
      { icon: 'briefcase' as const, label: 'Vendor Dashboard', route: '/vendor/dashboard', color: BLUE },
      { icon: 'credit-card' as const, label: 'Plans & Pricing', route: '/vendor/pricing', color: '#7C3AED' },
    ] : []),
    { icon: 'heart' as const, label: 'Saved Vendors', route: '/(tabs)/saved', color: '#E91E8C' },
    { icon: 'calendar' as const, label: 'My Event Tickets', route: '/events/tickets', color: '#F59E0B' },
    { icon: 'gift' as const, label: 'Referrals & Rewards', route: '/referrals', color: '#10B981' },
    { icon: 'settings' as const, label: 'Edit Profile', route: '/profile/edit', color: '#6B7280' },
  ];

  return (
    <ScrollView
      style={s.container}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 0) + 90 }}
    >
      {/* ── COVER PHOTO ── */}
      <View style={[s.coverWrap, { paddingTop: insets.top + webTop }]}>
        <Image source={{ uri: COVER_IMG }} style={s.cover} contentFit="cover" />
        <View style={s.coverOverlay} />
        <Pressable style={s.editCoverBtn} onPress={() => router.push('/profile/edit')}>
          <Feather name="edit-2" size={12} color="#fff" />
          <Text style={s.editCoverText}>Edit cover</Text>
        </Pressable>
      </View>

      {/* ── AVATAR + INFO ── */}
      <View style={s.infoSection}>
        {/* Avatar overlapping cover */}
        <View style={s.avatarWrap}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={s.avatar} contentFit="cover" />
          ) : (
            <View style={[s.avatar, { backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' }]}>
              <Text style={s.avatarInitial}>{(name[0] || 'V').toUpperCase()}</Text>
            </View>
          )}
          <View style={s.onlineDot} />
        </View>

        <View style={s.nameRow}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <Text style={s.name}>{name}</Text>
              {currentUser?.isVerified && (
                <Ionicons name="checkmark-circle" size={20} color={BLUE} />
              )}
            </View>
            <Text style={s.origin} numberOfLines={1}>
              {userType === 'vendor' ? 'Service Provider' : 'Community Member'}{origin ? ` · ${origin}` : ''}
            </Text>
          </View>
          <Pressable style={s.editIconBtn} onPress={() => router.push('/profile/edit')}>
            <Feather name="edit-2" size={16} color="#374151" />
          </Pressable>
        </View>

        {/* ── STATS ROW ── */}
        <View style={s.statsRow}>
          {[
            { value: reputation.reputationScore, label: 'Reputation' },
            { value: communities.length, label: 'Communities' },
            { value: eventCount, label: 'Events' },
          ].map(stat => (
            <View key={stat.label} style={s.statItem}>
              <Text style={s.statValue}>{stat.value}</Text>
              <Text style={s.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* ── ACTION BUTTONS ── */}
        <View style={s.actionRow}>
          <Pressable style={[s.primaryBtn, { backgroundColor: BLUE }]} onPress={() => router.push('/profile/edit')}>
            <Feather name="edit-2" size={15} color="#fff" />
            <Text style={s.primaryBtnText}>Edit Profile</Text>
          </Pressable>
          <Pressable style={s.secondaryBtn} onPress={() => router.push('/(tabs)/messages')}>
            <Feather name="message-square" size={15} color={BLUE} />
            <Text style={[s.secondaryBtnText, { color: BLUE }]}>Messages</Text>
          </Pressable>
          <Pressable style={s.moreBtn} onPress={() => router.push('/referrals')}>
            <Feather name="more-horizontal" size={18} color="#374151" />
          </Pressable>
        </View>
      </View>

      {/* ── PROFILE COMPLETENESS ── */}
      {completeness < 100 && (
        <Pressable style={s.completenessCard} onPress={() => router.push('/profile/edit')}>
          <View style={{ flex: 1 }}>
            <Text style={s.completenessTitle}>Complete your profile ({completeness}%)</Text>
            <Text style={s.completenessSub}>A complete profile gets 3× more connections</Text>
          </View>
          <View style={[s.completenessFill, { width: `${completeness}%` as any }]} />
          <View style={s.completenessBar} />
          <Feather name="chevron-right" size={18} color={BLUE} />
        </Pressable>
      )}

      {/* ── ABOUT ── */}
      {(currentUser?.interests?.length > 0 || currentUser?.languages?.length > 0) && (
        <View style={s.card}>
          <View style={s.cardHeader}>
            <Text style={s.cardTitle}>About</Text>
            <Pressable onPress={() => router.push('/profile/edit')}>
              <Text style={[s.cardEdit, { color: BLUE }]}>Edit</Text>
            </Pressable>
          </View>
          {currentUser?.languages?.length > 0 && (
            <View style={s.tagsWrap}>
              {currentUser.languages.map((lang: string) => (
                <View key={lang} style={[s.tag, { backgroundColor: BLUE + '12' }]}>
                  <Text style={[s.tagText, { color: BLUE }]}>{lang}</Text>
                </View>
              ))}
            </View>
          )}
          {currentUser?.interests?.length > 0 && (
            <View style={[s.tagsWrap, { marginTop: 8 }]}>
              {currentUser.interests.slice(0, 8).map((interest: string) => (
                <View key={interest} style={[s.tag, { backgroundColor: '#F3F4F6' }]}>
                  <Text style={[s.tagText, { color: '#374151' }]}>{interest}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* ── COMMUNITIES ── */}
      {communities.length > 0 && (
        <View style={s.card}>
          <View style={s.cardHeader}>
            <Text style={s.cardTitle}>Communities</Text>
            <Pressable onPress={() => router.push('/profile/edit')}>
              <Text style={[s.cardEdit, { color: BLUE }]}>See all</Text>
            </Pressable>
          </View>
          <View style={s.tagsWrap}>
            {communities.slice(0, 6).map((c: any) => (
              <View key={c.id} style={[s.commTag, { borderColor: '#E4E6EB' }]}>
                <View style={[s.commDot, { backgroundColor: c.color || BLUE }]} />
                <Text style={s.commTagText}>{c.name}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* ── MENU ITEMS ── */}
      <View style={s.menuCard}>
        {menuItems.map((item, i) => (
          <Pressable
            key={item.label}
            style={[s.menuRow, i < menuItems.length - 1 && { borderBottomWidth: 1, borderBottomColor: '#F9FAFB' }]}
            onPress={() => router.push(item.route as any)}
          >
            <View style={[s.menuIconWrap, { backgroundColor: (item.color || BLUE) + '14' }]}>
              <Feather name={item.icon} size={16} color={item.color || BLUE} />
            </View>
            <Text style={s.menuLabel}>{item.label}</Text>
            <Feather name="chevron-right" size={18} color="#9CA3AF" />
          </Pressable>
        ))}
      </View>

      {/* ── SIGN OUT ── */}
      <Pressable
        style={s.signOutBtn}
        onPress={async () => {
          await logout();
          showToast('Signed out', 'success');
          router.replace('/welcome');
        }}
      >
        <Feather name="log-out" size={16} color="#EF4444" />
        <Text style={s.signOutText}>Sign Out</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F2F5' },
  guestWrap: { flex: 1, alignItems: 'center', paddingHorizontal: 32, backgroundColor: '#fff', gap: 12 },
  guestIcon: { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  guestIconText: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 32 },
  guestTitle: { fontFamily: 'Inter_700Bold', fontSize: 26, color: '#111827', textAlign: 'center' },
  guestSub: { fontFamily: 'Inter_400Regular', fontSize: 15, color: '#6B7280', textAlign: 'center', lineHeight: 22 },
  guestBtn: { width: '100%', paddingVertical: 16, borderRadius: 16, alignItems: 'center', marginTop: 8 },
  guestBtnText: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 16 },
  guestBtnOutline: { width: '100%', paddingVertical: 16, borderRadius: 16, alignItems: 'center', borderWidth: 2 },
  guestBtnOutlineText: { fontFamily: 'Inter_700Bold', fontSize: 16 },
  coverWrap: { position: 'relative', height: 220 },
  cover: { ...StyleSheet.absoluteFillObject },
  coverOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.35)' },
  editCoverBtn: {
    position: 'absolute', bottom: 12, right: 12,
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
  },
  editCoverText: { color: '#fff', fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  infoSection: { backgroundColor: '#fff', paddingHorizontal: 16, paddingBottom: 16, marginBottom: 8 },
  avatarWrap: { position: 'relative', width: 96, marginTop: -48 },
  avatar: { width: 96, height: 96, borderRadius: 48, borderWidth: 4, borderColor: '#fff' },
  avatarInitial: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 36 },
  onlineDot: {
    position: 'absolute', bottom: 4, right: 4, width: 20, height: 20,
    borderRadius: 10, backgroundColor: '#22C55E', borderWidth: 3, borderColor: '#fff',
  },
  nameRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginTop: 10 },
  name: { fontFamily: 'Inter_700Bold', fontSize: 22, color: '#111827' },
  origin: { fontFamily: 'Inter_400Regular', fontSize: 13, color: '#6B7280', marginTop: 2 },
  editIconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0F2F5', alignItems: 'center', justifyContent: 'center' },
  statsRow: { flexDirection: 'row', paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#E4E6EB', marginTop: 12 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: 'Inter_700Bold', fontSize: 20, color: '#111827' },
  statLabel: { fontFamily: 'Inter_400Regular', fontSize: 12, color: '#6B7280', marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  primaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11, borderRadius: 12 },
  primaryBtnText: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 14 },
  secondaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11, borderRadius: 12, borderWidth: 1.5, borderColor: BLUE },
  secondaryBtnText: { fontFamily: 'Inter_700Bold', fontSize: 14 },
  moreBtn: { width: 44, height: 44, borderRadius: 12, borderWidth: 1.5, borderColor: '#E4E6EB', alignItems: 'center', justifyContent: 'center' },
  completenessCard: {
    backgroundColor: '#fff', marginBottom: 8, paddingHorizontal: 16, paddingVertical: 14,
    flexDirection: 'row', alignItems: 'center', gap: 10, position: 'relative', overflow: 'hidden',
  },
  completenessTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: '#111827' },
  completenessSub: { fontFamily: 'Inter_400Regular', fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  completenessBar: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, backgroundColor: '#F3F4F6' },
  completenessFill: { position: 'absolute', bottom: 0, left: 0, height: 3, backgroundColor: BLUE },
  card: { backgroundColor: '#fff', padding: 16, marginBottom: 8 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  cardTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, color: '#111827' },
  cardEdit: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  tagText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  commTag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  commDot: { width: 10, height: 10, borderRadius: 5 },
  commTagText: { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: '#111827' },
  menuCard: { backgroundColor: '#fff', marginBottom: 8 },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 14 },
  menuIconWrap: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 15, color: '#111827' },
  signOutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#fff', paddingVertical: 16, marginBottom: 8 },
  signOutText: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: '#EF4444' },
});
