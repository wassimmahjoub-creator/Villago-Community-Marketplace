import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  ActivityIndicator,
  Linking,
  useWindowDimensions,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import { apiRequest } from '@/lib/query-client';
import { useToast } from '@/components/Toast';
import Colors from '@/constants/colors';

interface SubscriptionData {
  subscription: { tier: string; status: string };
}

interface PlanFeature {
  text: string;
  included: boolean;
}

interface Plan {
  key: string;
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  popular: boolean;
  color: string;
  features: PlanFeature[];
  buttonStyle: 'disabled' | 'primary' | 'outline';
}

const PLANS: Plan[] = [
  {
    key: 'basic',
    name: 'Basic',
    monthlyPrice: 0,
    yearlyPrice: 0,
    popular: false,
    color: '#6B7280',
    buttonStyle: 'disabled',
    features: [
      { text: 'Listed in VillaGo', included: true },
      { text: '1 community tag', included: true },
      { text: 'Basic profile', included: true },
      { text: 'Video intro', included: false },
      { text: 'Analytics dashboard', included: false },
      { text: 'Self-serve promotions', included: false },
      { text: 'Priority placement', included: false },
      { text: 'Competitor insights', included: false },
    ],
  },
  {
    key: 'pro',
    name: 'Pro',
    monthlyPrice: 49,
    yearlyPrice: 470,
    popular: true,
    color: Colors.primary,
    buttonStyle: 'primary' as const,
    features: [
      { text: 'Everything in Basic', included: true },
      { text: 'Video intro', included: true },
      { text: 'Analytics dashboard', included: true },
      { text: 'Self-serve promotions', included: true },
      { text: '3 community tags', included: true },
      { text: 'Priority placement', included: false },
      { text: 'Competitor insights', included: false },
      { text: 'Managed campaigns', included: false },
    ],
  },
  {
    key: 'premium',
    name: 'Premium',
    monthlyPrice: 99,
    yearlyPrice: 950,
    popular: false,
    color: '#D4A017',
    buttonStyle: 'outline',
    features: [
      { text: 'Everything in Pro', included: true },
      { text: 'Unlimited communities', included: true },
      { text: 'Competitor insights', included: true },
      { text: 'Managed campaigns', included: true },
      { text: 'Priority placement', included: true },
      { text: 'Dedicated account manager', included: true },
      { text: 'Custom integrations', included: true },
      { text: 'White-glove onboarding', included: true },
    ],
  },
];

export default function PricingScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { currentUser } = useApp();
  const { width } = useWindowDimensions();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const { showToast } = useToast();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [loadingTier, setLoadingTier] = useState<string | null>(null);

  const isWide = Platform.OS === 'web' && width >= 900;

  const { data: dashboardData } = useQuery<SubscriptionData>({
    queryKey: ['/api/vendor/dashboard'],
    enabled: !!currentUser,
  });

  const currentTier = dashboardData?.subscription?.tier || 'basic';

  const handleUpgrade = async (tier: string) => {
    if (tier === currentTier || tier === 'basic') return;
    setLoadingTier(tier);
    try {
      const res = await apiRequest('POST', '/api/stripe/checkout', { tier, billingCycle });
      const json = await res.json();
      if (json.url) {
        Linking.openURL(json.url);
      } else {
        showToast('Could not start checkout', 'error');
      }
    } catch (err) {
      console.error('Checkout failed:', err);
      showToast('Checkout failed. Please try again.', 'error');
    } finally {
      setLoadingTier(null);
    }
  };

  const getButtonLabel = (planKey: string) => {
    if (planKey === currentTier) return 'Current Plan';
    if (planKey === 'basic') return 'Free Plan';
    if (currentTier === 'premium' && planKey === 'pro') return 'Switch to Pro';
    return `Upgrade to ${planKey.charAt(0).toUpperCase() + planKey.slice(1)}`;
  };

  const renderPlanCard = (plan: Plan) => {
    const isCurrentPlan = plan.key === currentTier;
    const price = billingCycle === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice;
    const perMonth = billingCycle === 'yearly' && plan.yearlyPrice > 0
      ? Math.round(plan.yearlyPrice / 12)
      : plan.monthlyPrice;

    return (
      <View
        key={plan.key}
        style={[
          styles.planCard,
          {
            backgroundColor: theme.surface,
            borderColor: plan.popular ? Colors.primary : theme.border,
            borderWidth: plan.popular ? 2 : 1,
          },
          isWide && { flex: 1 },
        ]}
      >
        {plan.popular && (
          <View style={styles.popularBadge}>
            <Feather name="star" size={12} color="#FFF" />
            <Text style={styles.popularBadgeText}>Most Popular</Text>
          </View>
        )}

        {isCurrentPlan && (
          <View style={[styles.currentBadge, { backgroundColor: Colors.success + '15' }]}>
            <Feather name="check-circle" size={12} color={Colors.success} />
            <Text style={[styles.currentBadgeText, { color: Colors.success }]}>Current</Text>
          </View>
        )}

        <Text style={[styles.planName, { color: plan.color }]}>{plan.name}</Text>

        <View style={styles.priceRow}>
          {plan.monthlyPrice === 0 ? (
            <Text style={[styles.priceAmount, { color: theme.text }]}>Free</Text>
          ) : (
            <>
              <Text style={[styles.priceCurrency, { color: theme.textSecondary }]}>$</Text>
              <Text style={[styles.priceAmount, { color: theme.text }]}>
                {billingCycle === 'monthly' ? price : perMonth}
              </Text>
              <Text style={[styles.pricePeriod, { color: theme.textSecondary }]}>/mo</Text>
            </>
          )}
        </View>

        {billingCycle === 'yearly' && plan.yearlyPrice > 0 && (
          <Text style={[styles.yearlyTotal, { color: theme.textTertiary }]}>
            ${price}/year (save 20%)
          </Text>
        )}

        <View style={styles.featuresList}>
          {plan.features.map((feature, i) => (
            <View key={i} style={styles.featureRow}>
              <Feather
                name={feature.included ? 'check' : 'x'}
                size={16}
                color={feature.included ? Colors.success : theme.textTertiary}
              />
              <Text
                style={[
                  styles.featureText,
                  { color: feature.included ? theme.text : theme.textTertiary },
                ]}
              >
                {feature.text}
              </Text>
            </View>
          ))}
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.planButton,
            isCurrentPlan && { backgroundColor: theme.surfaceSecondary, borderWidth: 1, borderColor: theme.border },
            !isCurrentPlan && plan.key === 'pro' && { backgroundColor: Colors.primary },
            !isCurrentPlan && plan.key === 'premium' && { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#D4A017' },
            !isCurrentPlan && plan.key === 'basic' && { backgroundColor: theme.surfaceSecondary, borderWidth: 1, borderColor: theme.border },
            pressed && !isCurrentPlan && plan.key !== 'basic' && { opacity: 0.9, transform: [{ scale: 0.98 }] },
          ]}
          onPress={() => handleUpgrade(plan.key)}
          disabled={isCurrentPlan || plan.key === 'basic' || !!loadingTier}
        >
          {loadingTier === plan.key ? (
            <ActivityIndicator size="small" color={plan.key === 'premium' ? '#D4A017' : '#FFF'} />
          ) : (
            <Text
              style={[
                styles.planButtonText,
                isCurrentPlan && { color: theme.textSecondary },
                !isCurrentPlan && plan.key === 'pro' && { color: '#FFF' },
                !isCurrentPlan && plan.key === 'premium' && { color: '#D4A017' },
                !isCurrentPlan && plan.key === 'basic' && { color: theme.textSecondary },
              ]}
            >
              {getButtonLabel(plan.key)}
            </Text>
          )}
        </Pressable>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.topBarTitle, { color: theme.text }]}>Plans</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 0) + 40 }}
      >
        <View style={styles.headerSection}>
          <Text style={[styles.heading, { color: theme.text }]}>Choose your VillaGo plan</Text>
          <Text style={[styles.subheading, { color: theme.textSecondary }]}>
            Grow your business with the right tools
          </Text>
        </View>

        <View style={[styles.toggleContainer, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
          <Pressable
            style={[
              styles.toggleOption,
              billingCycle === 'monthly' && [styles.toggleActive, { backgroundColor: theme.surface }],
            ]}
            onPress={() => setBillingCycle('monthly')}
          >
            <Text style={[styles.toggleText, { color: billingCycle === 'monthly' ? theme.text : theme.textSecondary }]}>
              Monthly
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.toggleOption,
              billingCycle === 'yearly' && [styles.toggleActive, { backgroundColor: theme.surface }],
            ]}
            onPress={() => setBillingCycle('yearly')}
          >
            <Text style={[styles.toggleText, { color: billingCycle === 'yearly' ? theme.text : theme.textSecondary }]}>
              Yearly
            </Text>
            <View style={styles.saveBadge}>
              <Text style={styles.saveBadgeText}>-20%</Text>
            </View>
          </Pressable>
        </View>

        <View style={[styles.plansContainer, isWide && styles.plansRow]}>
          {PLANS.map(renderPlanCard)}
        </View>

        <View style={styles.trustSection}>
          <View style={styles.trustRow}>
            <View style={[styles.trustBadge, { backgroundColor: theme.surfaceSecondary }]}>
              <Feather name="lock" size={16} color={Colors.primary} />
              <Text style={[styles.trustText, { color: theme.textSecondary }]}>Secure payment</Text>
            </View>
            <View style={[styles.trustBadge, { backgroundColor: theme.surfaceSecondary }]}>
              <Feather name="refresh-cw" size={16} color={Colors.primary} />
              <Text style={[styles.trustText, { color: theme.textSecondary }]}>Cancel anytime</Text>
            </View>
          </View>
        </View>

        <Pressable
          style={styles.supportLink}
          onPress={() => router.push('/chat')}
        >
          <Feather name="message-circle" size={16} color={Colors.primary} />
          <Text style={[styles.supportLinkText, { color: Colors.primary }]}>
            Questions? Chat with VillaGo support
          </Text>
        </Pressable>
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
    gap: 12,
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
  headerSection: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 8,
  },
  heading: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    textAlign: 'center',
    lineHeight: 32,
  },
  subheading: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    marginTop: 8,
  },
  toggleContainer: {
    flexDirection: 'row',
    alignSelf: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    marginTop: 20,
    marginBottom: 24,
  },
  toggleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  toggleActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  toggleText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  saveBadge: {
    backgroundColor: Colors.success + '18',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  saveBadgeText: {
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    color: Colors.success,
  },
  plansContainer: {
    paddingHorizontal: 20,
    gap: 16,
  },
  plansRow: {
    flexDirection: 'row',
    gap: 16,
  },
  planCard: {
    borderRadius: 20,
    padding: 24,
    position: 'relative',
    overflow: 'hidden',
  },
  popularBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomLeftRadius: 12,
  },
  popularBadgeText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
  currentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  currentBadgeText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  planName: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  priceCurrency: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    marginRight: 2,
  },
  priceAmount: {
    fontSize: 40,
    fontFamily: 'Inter_700Bold',
    lineHeight: 44,
  },
  pricePeriod: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    marginLeft: 4,
  },
  yearlyTotal: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    marginBottom: 4,
  },
  featuresList: {
    gap: 10,
    marginTop: 20,
    marginBottom: 24,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    flex: 1,
  },
  planButton: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planButtonText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  trustSection: {
    paddingHorizontal: 20,
    marginTop: 32,
    alignItems: 'center',
  },
  trustRow: {
    flexDirection: 'row',
    gap: 12,
  },
  trustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  trustText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  supportLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 24,
    paddingVertical: 12,
  },
  supportLinkText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
});
