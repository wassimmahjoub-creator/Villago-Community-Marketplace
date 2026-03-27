import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Share,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import { useToast } from '@/components/Toast';
import Colors from '@/constants/colors';
import { apiRequest } from '@/lib/query-client';

interface ReferralData {
  code: string;
  totalEarned: number;
  referrals: Array<{
    id: number;
    referredName: string;
    status: 'pending' | 'completed';
    reward: number;
    createdAt: string;
  }>;
}

export default function ReferralsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { isAuthenticated } = useApp();
  const { showToast } = useToast();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const { data, isLoading } = useQuery<ReferralData>({
    queryKey: ['/api/user/referral'],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/user/referral');
      if (!res.ok) throw new Error('Failed to fetch referral data');
      return res.json();
    },
  });

  const referralLink = data?.code ? `https://villago.io/join?ref=${data.code}` : '';

  const handleCopy = async () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(referralLink);
      }
    } catch {}
    showToast('Referral link copied!', 'success');
  };

  const handleShare = async () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await Share.share({
        message: `Join VillaGo — find community-trusted professionals near you. Use my link: ${referralLink}`,
        url: referralLink,
      });
    } catch {}
  };

  const completedCount = data?.referrals.filter(r => r.status === 'completed').length || 0;
  const pendingCount = data?.referrals.filter(r => r.status === 'pending').length || 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Feather name="arrow-left" size={22} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Referral Rewards</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]} showsVerticalScrollIndicator={false}>
        <View style={[styles.heroCard, { backgroundColor: Colors.primary }]}>
          <View style={styles.heroIcon}>
            <Feather name="gift" size={28} color="#FFF" />
          </View>
          <Text style={styles.heroTitle}>Invite friends, earn rewards</Text>
          <Text style={styles.heroSub}>Get $10 credit for every friend who joins VillaGo through your link.</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{completedCount}</Text>
              <Text style={styles.statLabel}>Joined</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>${data?.totalEarned || 0}</Text>
              <Text style={styles.statLabel}>Earned</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{pendingCount}</Text>
              <Text style={styles.statLabel}>Pending</Text>
            </View>
          </View>
        </View>

        <View style={[styles.codeCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.codeLabel, { color: theme.textSecondary }]}>Your referral code</Text>
          {isLoading ? (
            <ActivityIndicator color={Colors.primary} style={{ marginVertical: 12 }} />
          ) : (
            <Text style={[styles.code, { color: Colors.primary }]}>{data?.code || '—'}</Text>
          )}
          <View style={styles.codeActions}>
            <Pressable
              style={[styles.codeBtn, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border, borderWidth: 1 }]}
              onPress={handleCopy}
            >
              <Feather name="copy" size={16} color={theme.text} />
              <Text style={[styles.codeBtnText, { color: theme.text }]}>Copy link</Text>
            </Pressable>
            <Pressable
              style={[styles.codeBtn, { backgroundColor: Colors.primary }]}
              onPress={handleShare}
            >
              <Feather name="share-2" size={16} color="#FFF" />
              <Text style={[styles.codeBtnText, { color: '#FFF' }]}>Share</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>How it works</Text>
          {[
            { icon: 'share-2', title: 'Share your link', desc: 'Send your unique referral link to friends or community members.' },
            { icon: 'user-plus', title: 'They join VillaGo', desc: 'Your contact signs up using your link and creates their account.' },
            { icon: 'dollar-sign', title: 'You both earn', desc: 'You get $10 credit. They get $5 off their first booking.' },
          ].map((step, i) => (
            <View key={i} style={styles.step}>
              <View style={[styles.stepIcon, { backgroundColor: Colors.primary + '15' }]}>
                <Feather name={step.icon as any} size={20} color={Colors.primary} />
              </View>
              <View style={styles.stepText}>
                <Text style={[styles.stepTitle, { color: theme.text }]}>{step.title}</Text>
                <Text style={[styles.stepDesc, { color: theme.textSecondary }]}>{step.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {(data?.referrals.length || 0) > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Your referrals</Text>
            {data!.referrals.map(ref => (
              <View key={ref.id} style={[styles.referralRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={[styles.refAvatar, { backgroundColor: Colors.primary + '15' }]}>
                  <Feather name="user" size={18} color={Colors.primary} />
                </View>
                <View style={styles.refInfo}>
                  <Text style={[styles.refName, { color: theme.text }]}>{ref.referredName}</Text>
                  <Text style={[styles.refDate, { color: theme.textSecondary }]}>
                    {new Date(ref.createdAt).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </Text>
                </View>
                <View style={[styles.refBadge, { backgroundColor: ref.status === 'completed' ? Colors.success + '15' : '#F59E0B15' }]}>
                  <Text style={[styles.refBadgeText, { color: ref.status === 'completed' ? Colors.success : '#F59E0B' }]}>
                    {ref.status === 'completed' ? `+$${ref.reward}` : 'Pending'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  content: { padding: 16, gap: 16 },
  heroCard: {
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  heroTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: '#FFF', textAlign: 'center', marginBottom: 8 },
  heroSub: { fontSize: 13, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.85)', textAlign: 'center', lineHeight: 19, marginBottom: 20 },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    width: '100%',
    justifyContent: 'space-around',
  },
  statItem: { alignItems: 'center', flex: 1 },
  statDivider: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.3)' },
  statNumber: { fontSize: 22, fontFamily: 'Inter_700Bold', color: '#FFF' },
  statLabel: { fontSize: 11, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  codeCard: { borderRadius: 16, padding: 20, borderWidth: 1, alignItems: 'center' },
  codeLabel: { fontSize: 12, fontFamily: 'Inter_500Medium', marginBottom: 8 },
  code: { fontSize: 22, fontFamily: 'Inter_700Bold', letterSpacing: 2, marginBottom: 16 },
  codeActions: { flexDirection: 'row', gap: 10, width: '100%' },
  codeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 12 },
  codeBtnText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  section: { gap: 0 },
  sectionTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold', marginBottom: 14 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, marginBottom: 16 },
  stepIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stepText: { flex: 1, paddingTop: 4 },
  stepTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold', marginBottom: 2 },
  stepDesc: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  referralRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 8 },
  refAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  refInfo: { flex: 1 },
  refName: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  refDate: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 1 },
  refBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  refBadgeText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
});
