import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/lib/theme';
import { useToast } from '@/components/Toast';
import Colors from '@/constants/colors';

export default function ReferralsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { showToast } = useToast();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const referrals = [
    { name: 'Sarah K.', date: 'Feb 15, 2024', amount: '$10', status: 'completed' },
    { name: 'Omar M.', date: 'Jan 28, 2024', amount: '$10', status: 'completed' },
    { name: 'Lisa T.', date: 'Jan 10, 2024', amount: '$10', status: 'completed' },
    { name: 'Ahmad R.', date: 'Dec 20, 2023', amount: '$10', status: 'completed' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.topBarTitle, { color: theme.text }]}>Referral Rewards</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 0) + 40 }}
      >
        <LinearGradient
          colors={[Colors.primary, Colors.primaryDark, '#042F2E']}
          style={styles.heroCard}
        >
          <View style={styles.heroBadge}>
            <Feather name="users" size={12} color="#FFFFFF" />
            <Text style={styles.heroBadgeText}>Grow our Community</Text>
          </View>
          <Text style={styles.heroTitle}>Invite a friend, you both get $10 credit</Text>
          <Text style={styles.heroSubtitle}>Share Konekt with people who need trusted community professionals</Text>
        </LinearGradient>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>Your Unique Referral Code</Text>
          <View style={[styles.codeCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.codeText, { color: theme.text }]}>KONEKT2024</Text>
            <Pressable
              style={styles.copyBtn}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                showToast('Referral code copied!', 'success');
              }}
            >
              <Feather name="copy" size={18} color={Colors.primary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.shareSection}>
          <Pressable style={styles.shareMainBtn}>
            <Feather name="share-2" size={18} color="#FFFFFF" />
            <Text style={styles.shareMainText}>Invite Friends</Text>
          </Pressable>
          <View style={styles.shareRow}>
            <Pressable style={[styles.shareBtn, { backgroundColor: '#25D366' }]}>
              <Feather name="message-circle" size={18} color="#FFFFFF" />
              <Text style={styles.shareBtnText}>WhatsApp</Text>
            </Pressable>
            <Pressable style={[styles.shareBtn, { backgroundColor: theme.surfaceSecondary }]}>
              <Feather name="mail" size={18} color={theme.text} />
              <Text style={[styles.shareBtnText, { color: theme.text }]}>Email</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.rewardsCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.rewardsTitle, { color: theme.text }]}>Your Rewards</Text>
          <Text style={[styles.rewardsBalance, { color: Colors.primary }]}>$40.00</Text>
          <Text style={[styles.rewardsSubtext, { color: theme.textSecondary }]}>Available credit</Text>

          <View style={styles.progressSection}>
            <View style={[styles.progressBar, { backgroundColor: theme.surfaceSecondary }]}>
              <View style={[styles.progressFill, { width: '80%' }]} />
            </View>
            <Text style={[styles.progressText, { color: theme.textSecondary }]}>
              4 referrals - 1 more for $50 bonus!
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Successful Referrals</Text>
          {referrals.map((ref, i) => (
            <View key={i} style={[styles.referralItem, { borderBottomColor: theme.borderLight }]}>
              <View style={[styles.referralAvatar, { backgroundColor: Colors.primary + '15' }]}>
                <Text style={styles.referralInitial}>{ref.name.charAt(0)}</Text>
              </View>
              <View style={styles.referralInfo}>
                <Text style={[styles.referralName, { color: theme.text }]}>{ref.name}</Text>
                <Text style={[styles.referralDate, { color: theme.textTertiary }]}>{ref.date}</Text>
              </View>
              <View style={styles.referralAmount}>
                <Text style={[styles.amountText, { color: Colors.success }]}>{ref.amount}</Text>
                <Feather name="check-circle" size={14} color={Colors.success} />
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    flex: 1,
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    textAlign: 'center',
  },
  heroCard: {
    margin: 20,
    borderRadius: 20,
    padding: 24,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  heroBadgeText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: '#FFFFFF',
  },
  heroTitle: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    lineHeight: 28,
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 20,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    marginBottom: 8,
  },
  codeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  codeText: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 2,
  },
  copyBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
    gap: 10,
  },
  shareMainBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareMainText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
  shareRow: {
    flexDirection: 'row',
    gap: 10,
  },
  shareBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  shareBtnText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: '#FFFFFF',
  },
  rewardsCard: {
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 24,
  },
  rewardsTitle: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    marginBottom: 8,
  },
  rewardsBalance: {
    fontSize: 36,
    fontFamily: 'Inter_700Bold',
    marginBottom: 2,
  },
  rewardsSubtext: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    marginBottom: 16,
  },
  progressSection: {
    width: '100%',
    gap: 8,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 12,
  },
  referralItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  referralAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  referralInitial: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  referralInfo: {
    flex: 1,
  },
  referralName: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  referralDate: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  referralAmount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  amountText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
});
