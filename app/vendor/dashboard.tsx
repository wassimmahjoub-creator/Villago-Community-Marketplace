import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import Colors from '@/constants/colors';
import { apiRequest, getApiUrl, getAuthToken } from '@/lib/query-client';

type TabKey = 'overview' | 'analytics' | 'leads' | 'boost';

interface DashboardData {
  subscription: { tier: string; status: string; currentPeriodEnd: string | null };
  analytics: {
    views30d: number;
    views7d: number;
    viewsByDay: Array<{ date: string; count: number }>;
    communityTraffic: Array<{ communityName: string; color: string; count: number }>;
    confirmations: number;
    rating: number;
    reviewCount: number;
  };
  activePromotions: Array<{ id: number; type: string; status: string; startDate: string; endDate: string; amount: number }>;
  recentInvoices: Array<{ id: number; amount: number; description: string; status: string; paidAt: string | null; createdAt: string }>;
  roi: number;
  visibilityScore: number;
  quickWins: Array<{ tip: string; action: string; impact: string }>;
  tierCost: number;
}

const BOOST_OPTIONS = [
  { type: 'search_boost', name: 'Search Boost', price: '£19', desc: 'Top of search results for 48 hours', icon: 'trending-up' as const, duration: '48h' },
  { type: 'community_spotlight', name: 'Community Spotlight', price: '£29/wk', desc: 'Featured in community carousel', icon: 'star' as const, duration: '1 week' },
  { type: 'newcomer_priority', name: 'Newcomer Priority', price: '£39/wk', desc: 'First result for new users', icon: 'compass' as const, duration: '1 week' },
  { type: 'review_accelerator', name: 'Review Accelerator', price: '£9', desc: 'Send 50 SMS review requests', icon: 'message-circle' as const, duration: '30 days' },
];

const TIER_FEATURES = [
  { feature: 'Listed in marketplace', basic: true, pro: true, premium: true },
  { feature: 'Community tags', basic: '1', pro: '3', premium: 'Unlimited' },
  { feature: 'Video intro', basic: false, pro: true, premium: true },
  { feature: 'Analytics dashboard', basic: false, pro: true, premium: true },
  { feature: 'Self-serve boosts', basic: false, pro: true, premium: true },
  { feature: 'Priority placement', basic: false, pro: false, premium: true },
  { feature: 'Competitor insights', basic: false, pro: false, premium: true },
  { feature: 'Managed campaigns', basic: false, pro: false, premium: true },
];

function LeadsTab({ theme }: { theme: any }) {
  const [leads, setLeads] = useState<any[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(true);

  useEffect(() => {
    const fetchLeads = async () => {
      try {
        const token = await getAuthToken();
        const base = getApiUrl();
        const res = await globalThis.fetch(new URL('/api/vendor/leads', base).toString(), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setLeads(data);
        }
      } catch {}
      setLeadsLoading(false);
    };
    fetchLeads();
  }, []);

  const sourceLabels: Record<string, { label: string; icon: string; color: string }> = {
    profile_view: { label: 'Profile View', icon: 'eye', color: Colors.primary },
    booking: { label: 'Booking', icon: 'calendar', color: Colors.success },
    message: { label: 'Message', icon: 'message-circle', color: Colors.accent },
    search: { label: 'Search', icon: 'search', color: '#F59E0B' },
    community_question: { label: 'Community', icon: 'users', color: Colors.primary },
  };

  const statusColors: Record<string, string> = {
    new: Colors.primary,
    contacted: '#F59E0B',
    converted: Colors.success,
    lost: '#EF4444',
  };

  if (leadsLoading) {
    return (
      <View style={{ padding: 40, alignItems: 'center' }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={lStyles.container}>
      <View style={lStyles.header}>
        <Text style={[lStyles.title, { color: theme.text }]}>Lead Pipeline</Text>
        <Text style={[lStyles.subtitle, { color: theme.textSecondary }]}>
          Track people who've interacted with your business
        </Text>
      </View>

      {leads.length === 0 ? (
        <View style={[lStyles.emptyCard, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
          <Feather name="inbox" size={32} color={theme.textTertiary} />
          <Text style={[lStyles.emptyTitle, { color: theme.text }]}>No leads yet</Text>
          <Text style={[lStyles.emptySub, { color: theme.textSecondary }]}>
            When people view your profile, book appointments, or message you, they'll appear here.
          </Text>
        </View>
      ) : (
        <View style={lStyles.list}>
          {leads.map((lead) => {
            const src = sourceLabels[lead.source] || { label: lead.source, icon: 'user', color: theme.textSecondary };
            return (
              <View key={lead.id} style={[lStyles.leadCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={lStyles.leadTop}>
                  <View style={[lStyles.leadAvatar, { backgroundColor: src.color + '15' }]}>
                    <Feather name={src.icon as any} size={16} color={src.color} />
                  </View>
                  <View style={lStyles.leadInfo}>
                    <Text style={[lStyles.leadName, { color: theme.text }]}>{lead.userName || lead.seekerName || 'Anonymous'}</Text>
                    <Text style={[lStyles.leadTime, { color: theme.textTertiary }]}>
                      {lead.createdAt ? new Date(lead.createdAt).toLocaleDateString('en-GB', { month: 'short', day: 'numeric' }) : ''}
                    </Text>
                  </View>
                  <View style={[lStyles.statusBadge, { backgroundColor: (statusColors[lead.status] || theme.textTertiary) + '15' }]}>
                    <Text style={[lStyles.statusText, { color: statusColors[lead.status] || theme.textTertiary }]}>
                      {lead.status}
                    </Text>
                  </View>
                </View>
                <View style={[lStyles.sourceTag, { backgroundColor: src.color + '10' }]}>
                  <Feather name={src.icon as any} size={11} color={src.color} />
                  <Text style={[lStyles.sourceText, { color: src.color }]}>{src.label}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const lStyles = StyleSheet.create({
  container: { padding: 20 },
  header: { marginBottom: 16 },
  title: { fontSize: 18, fontFamily: 'Inter_700Bold', marginBottom: 4 },
  subtitle: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  emptyCard: { borderRadius: 16, borderWidth: 1, padding: 32, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  emptySub: { fontSize: 13, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 19 },
  list: { gap: 10 },
  leadCard: { borderRadius: 14, borderWidth: 1, padding: 14 },
  leadTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  leadAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  leadInfo: { flex: 1 },
  leadName: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  leadTime: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', textTransform: 'capitalize' as const },
  sourceTag: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  sourceText: { fontSize: 11, fontFamily: 'Inter_500Medium' },
});

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { currentUser } = useApp();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [annoTitle, setAnnoTitle] = useState('');
  const [annoBody, setAnnoBody] = useState('');
  const [annoType, setAnnoType] = useState<'update' | 'promotion' | 'offer'>('update');
  const [annoCta, setAnnoCta] = useState<'none' | 'book_now' | 'learn_more' | 'contact'>('none');
  const [annoImageUrl, setAnnoImageUrl] = useState('');
  const [annoPosting, setAnnoPosting] = useState(false);
  const [aiCopilotLoading, setAiCopilotLoading] = useState(false);
  const [aiTips, setAiTips] = useState<Array<{ title: string; description: string; priority: string }>>([]);
  const [aiTipsLoading, setAiTipsLoading] = useState(false);

  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ['/api/vendor/dashboard'],
    enabled: !!currentUser,
  });

  const handleStripeAction = async (endpoint: string, body?: object) => {
    try {
      const res = await apiRequest('POST', endpoint, body);
      const json = await res.json();
      if (json.url) {
        Linking.openURL(json.url);
      }
    } catch (err) {
      console.error('Stripe action failed:', err);
    }
  };

  const handlePostAnnouncement = async () => {
    if (!annoTitle.trim() || !annoBody.trim()) {
      Alert.alert('Missing Info', 'Please add a title and description for your announcement.');
      return;
    }
    setAnnoPosting(true);
    try {
      const token = await getAuthToken();
      const base = getApiUrl();
      const url = new URL('/api/vendor/announcements', base);
      const res = await fetch(url.toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: annoTitle.trim(),
          body: annoBody.trim(),
          type: annoType,
          ctaType: annoCta !== 'none' ? annoCta : undefined,
          imageUrl: annoImageUrl.trim() || undefined,
        }),
      });
      if (res.ok) {
        setAnnoTitle('');
        setAnnoBody('');
        setAnnoType('update');
        setAnnoCta('none');
        setAnnoImageUrl('');
        Alert.alert('Posted', 'Your announcement is now live on the home feed.');
      } else {
        const err = await res.json();
        Alert.alert('Error', err.message || 'Failed to post announcement');
      }
    } catch {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setAnnoPosting(false);
    }
  };

  const handleAiDraftAnnouncement = async () => {
    setAiCopilotLoading(true);
    try {
      const token = await getAuthToken();
      const base = getApiUrl();
      const res = await globalThis.fetch(new URL('/api/ai/vendor-copilot', base).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'draft_announcement' }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.result) {
          if (json.result.title) setAnnoTitle(json.result.title);
          if (json.result.body) setAnnoBody(json.result.body);
          if (json.result.type && ['update', 'promotion', 'offer'].includes(json.result.type)) {
            setAnnoType(json.result.type);
          }
        }
      }
    } catch {} finally {
      setAiCopilotLoading(false);
    }
  };

  const handleAiProfileTips = async () => {
    setAiTipsLoading(true);
    try {
      const token = await getAuthToken();
      const base = getApiUrl();
      const res = await globalThis.fetch(new URL('/api/ai/vendor-copilot', base).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'profile_tips' }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.result?.tips) setAiTips(json.result.tips);
      }
    } catch {} finally {
      setAiTipsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={24} color={theme.text} />
          </Pressable>
          <Text style={[styles.topBarTitle, { color: theme.text }]}>Dashboard</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </View>
    );
  }

  const dashboard = data;
  const tier = dashboard?.subscription?.tier || 'basic';
  const tierLabel = tier.charAt(0).toUpperCase() + tier.slice(1);

  const tabs: Array<{ key: TabKey; label: string; icon: string }> = [
    { key: 'overview', label: 'Overview', icon: 'grid' },
    { key: 'analytics', label: 'Analytics', icon: 'bar-chart-2' },
    { key: 'leads', label: 'Leads', icon: 'users' },
    { key: 'boost', label: 'Boost', icon: 'zap' },
  ];

  const maxViewCount = Math.max(...(dashboard?.analytics?.viewsByDay?.map(d => d.count) || [1]), 1);
  const maxCommunityCount = Math.max(...(dashboard?.analytics?.communityTraffic?.map(d => d.count) || [1]), 1);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.topBarTitle, { color: theme.text }]}>Dashboard</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={[styles.tabRow, { borderBottomColor: theme.border }]}>
        {tabs.map(tab => (
          <Pressable
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Feather name={tab.icon as any} size={16} color={activeTab === tab.key ? Colors.primary : theme.textSecondary} />
            <Text style={[styles.tabText, { color: activeTab === tab.key ? Colors.primary : theme.textSecondary }]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 0) + 40 }}
      >
        {activeTab === 'overview' && (
          <View>
            <View style={[styles.roiCard, { backgroundColor: Colors.primary }]}>
              <Text style={styles.roiLabel}>This Month's ROI</Text>
              <Text style={styles.roiValue}>£{dashboard?.roi ?? 0}</Text>
              <Text style={styles.roiSubtext}>
                Est. revenue £{Math.round((dashboard?.analytics?.views30d || 0) * 2.5)} · {tierLabel} plan cost £{dashboard?.tierCost ?? 0}
              </Text>
            </View>

            <View style={styles.sectionPad}>
              <View style={styles.rowBetween}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Visibility Score</Text>
                <View style={[styles.tierBadge, { backgroundColor: tier === 'premium' ? Colors.accent + '15' : tier === 'pro' ? Colors.primary + '15' : theme.surfaceSecondary }]}>
                  <Text style={[styles.tierBadgeText, { color: tier === 'premium' ? Colors.accent : tier === 'pro' ? Colors.primary : theme.textSecondary }]}>
                    {tierLabel}
                  </Text>
                </View>
              </View>
              <View style={[styles.scoreBar, { backgroundColor: theme.surfaceSecondary }]}>
                <View style={[styles.scoreBarFill, { width: `${dashboard?.visibilityScore || 0}%` }]} />
              </View>
              <Text style={[styles.scoreText, { color: theme.textSecondary }]}>
                {dashboard?.visibilityScore || 0}/100
              </Text>
            </View>

            {(dashboard?.quickWins?.length ?? 0) > 0 && (
              <View style={styles.sectionPad}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Quick Wins</Text>
                {dashboard!.quickWins.map((win, i) => (
                  <View key={i} style={[styles.quickWinCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <View style={styles.quickWinContent}>
                      <Text style={[styles.quickWinTip, { color: theme.text }]}>{win.tip}</Text>
                      <Text style={[styles.quickWinImpact, { color: Colors.success }]}>{win.impact}</Text>
                    </View>
                    <Pressable
                      style={styles.quickWinBtn}
                      onPress={() => {
                        if (win.action === 'add_video') router.push('/vendor/setup');
                        if (win.action === 'update_communities') router.push('/onboarding');
                      }}
                    >
                      <Feather name="arrow-right" size={16} color="#FFF" />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.sectionPad}>
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Feather name="zap" size={16} color={Colors.primary} />
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>AI Profile Tips</Text>
                </View>
                <Pressable
                  onPress={handleAiProfileTips}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: Colors.primary + '10' }}
                  disabled={aiTipsLoading}
                >
                  {aiTipsLoading ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  ) : (
                    <Feather name="refresh-cw" size={12} color={Colors.primary} />
                  )}
                  <Text style={{ fontSize: 12, fontFamily: 'Inter_500Medium', color: Colors.primary }}>{aiTipsLoading ? 'Analyzing...' : 'Get Tips'}</Text>
                </Pressable>
              </View>
              {aiTips.length > 0 ? (
                <View style={{ gap: 8, marginTop: 8 }}>
                  {aiTips.map((tip, i) => (
                    <View key={i} style={[styles.quickWinCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                      <View style={{ flex: 1, gap: 4 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tip.priority === 'high' ? Colors.primary : tip.priority === 'medium' ? '#F59E0B' : Colors.success }} />
                          <Text style={[styles.quickWinTip, { color: theme.text }]}>{tip.title}</Text>
                        </View>
                        <Text style={{ fontSize: 12, fontFamily: 'Inter_400Regular', color: theme.textSecondary, lineHeight: 18 }}>{tip.description}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={{ fontSize: 13, fontFamily: 'Inter_400Regular', color: theme.textSecondary, marginTop: 6 }}>
                  Tap "Get Tips" for AI-powered suggestions to improve your profile
                </Text>
              )}
            </View>

            <View style={[styles.statsGrid, { paddingHorizontal: 20 }]}>
              <View style={[styles.statCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Feather name="eye" size={20} color={Colors.primary} />
                <Text style={[styles.statCardNumber, { color: theme.text }]}>{dashboard?.analytics?.views30d || 0}</Text>
                <Text style={[styles.statCardLabel, { color: theme.textSecondary }]}>Views (30d)</Text>
              </View>
              <View style={[styles.statCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Feather name="check-circle" size={20} color={Colors.success} />
                <Text style={[styles.statCardNumber, { color: theme.text }]}>{dashboard?.analytics?.confirmations || 0}</Text>
                <Text style={[styles.statCardLabel, { color: theme.textSecondary }]}>Confirmations</Text>
              </View>
              <View style={[styles.statCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Feather name="star" size={20} color="#F59E0B" />
                <Text style={[styles.statCardNumber, { color: theme.text }]}>{(dashboard?.analytics?.rating || 0).toFixed(1)}</Text>
                <Text style={[styles.statCardLabel, { color: theme.textSecondary }]}>Rating</Text>
              </View>
              <View style={[styles.statCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Feather name="message-square" size={20} color={Colors.primary} />
                <Text style={[styles.statCardNumber, { color: theme.text }]}>{dashboard?.analytics?.reviewCount || 0}</Text>
                <Text style={[styles.statCardLabel, { color: theme.textSecondary }]}>Reviews</Text>
              </View>
            </View>

            <View style={styles.sectionPad}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Actionable Insights</Text>
              {(dashboard?.analytics?.views30d || 0) > 0 && (dashboard?.analytics?.views30d || 0) < 20 && (
                <Pressable
                  style={[styles.insightCard, { backgroundColor: Colors.primary + '08', borderColor: Colors.primary + '20' }]}
                  onPress={() => setActiveTab('boost')}
                >
                  <Feather name="trending-up" size={16} color={Colors.primary} />
                  <View style={styles.insightText}>
                    <Text style={[styles.insightTitle, { color: theme.text }]}>Post an announcement to boost views</Text>
                    <Text style={[styles.insightSub, { color: theme.textSecondary }]}>Vendors who post weekly get 3x more profile visits</Text>
                  </View>
                  <Feather name="chevron-right" size={16} color={Colors.primary} />
                </Pressable>
              )}
              {(dashboard?.analytics?.reviewCount || 0) < 5 && (
                <Pressable
                  style={[styles.insightCard, { backgroundColor: '#F59E0B08', borderColor: '#F59E0B20' }]}
                  onPress={() => {
                    if (currentUser?.id) {
                      router.push({ pathname: '/vendor/[id]' as any, params: { id: currentUser.id } });
                    }
                  }}
                >
                  <Feather name="star" size={16} color="#F59E0B" />
                  <View style={styles.insightText}>
                    <Text style={[styles.insightTitle, { color: theme.text }]}>Ask clients to leave reviews</Text>
                    <Text style={[styles.insightSub, { color: theme.textSecondary }]}>Vendors with 5+ reviews get 40% more bookings</Text>
                  </View>
                  <Feather name="chevron-right" size={16} color="#F59E0B" />
                </Pressable>
              )}
              {(dashboard?.analytics?.confirmations || 0) < 3 && (
                <Pressable
                  style={[styles.insightCard, { backgroundColor: Colors.success + '08', borderColor: Colors.success + '20' }]}
                  onPress={() => {
                    if (currentUser?.id) {
                      router.push({ pathname: '/vendor/[id]' as any, params: { id: currentUser.id } });
                    }
                  }}
                >
                  <Feather name="users" size={16} color={Colors.success} />
                  <View style={styles.insightText}>
                    <Text style={[styles.insightTitle, { color: theme.text }]}>Get community confirmations</Text>
                    <Text style={[styles.insightSub, { color: theme.textSecondary }]}>Share your profile link — confirmations build trust</Text>
                  </View>
                  <Feather name="chevron-right" size={16} color={Colors.success} />
                </Pressable>
              )}
              {!dashboard?.analytics?.rating && (
                <Pressable
                  style={[styles.insightCard, { backgroundColor: Colors.accent + '08', borderColor: Colors.accent + '20' }]}
                  onPress={() => router.push('/vendor/setup' as any)}
                >
                  <Feather name="video" size={16} color={Colors.accent} />
                  <View style={styles.insightText}>
                    <Text style={[styles.insightTitle, { color: theme.text }]}>Add a video introduction</Text>
                    <Text style={[styles.insightSub, { color: theme.textSecondary }]}>Profiles with video get 2x more engagement</Text>
                  </View>
                  <Feather name="chevron-right" size={16} color={Colors.accent} />
                </Pressable>
              )}
            </View>

            <View style={styles.sectionPad}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Subscription</Text>
              <View style={[styles.tierTable, { borderColor: theme.border }]}>
                <View style={[styles.tierTableHeader, { backgroundColor: theme.surfaceSecondary }]}>
                  <Text style={[styles.tierTableHeaderText, { color: theme.textSecondary, flex: 2 }]}>Feature</Text>
                  <Text style={[styles.tierTableHeaderText, { color: theme.textSecondary }]}>Basic</Text>
                  <Text style={[styles.tierTableHeaderText, { color: Colors.primary }]}>Pro</Text>
                  <Text style={[styles.tierTableHeaderText, { color: Colors.accent }]}>Premium</Text>
                </View>
                {TIER_FEATURES.map((row, i) => (
                  <View key={i} style={[styles.tierTableRow, { borderColor: theme.border }]}>
                    <Text style={[styles.tierTableCell, { color: theme.text, flex: 2 }]}>{row.feature}</Text>
                    <View style={styles.tierTableCell}>
                      {typeof row.basic === 'boolean' ? (
                        <Feather name={row.basic ? 'check' : 'x'} size={14} color={row.basic ? Colors.success : theme.textTertiary} />
                      ) : (
                        <Text style={[styles.tierCellText, { color: theme.textSecondary }]}>{row.basic}</Text>
                      )}
                    </View>
                    <View style={styles.tierTableCell}>
                      {typeof row.pro === 'boolean' ? (
                        <Feather name={row.pro ? 'check' : 'x'} size={14} color={row.pro ? Colors.success : theme.textTertiary} />
                      ) : (
                        <Text style={[styles.tierCellText, { color: Colors.primary }]}>{row.pro}</Text>
                      )}
                    </View>
                    <View style={styles.tierTableCell}>
                      {typeof row.premium === 'boolean' ? (
                        <Feather name={row.premium ? 'check' : 'x'} size={14} color={row.premium ? Colors.success : theme.textTertiary} />
                      ) : (
                        <Text style={[styles.tierCellText, { color: Colors.accent }]}>{row.premium}</Text>
                      )}
                    </View>
                  </View>
                ))}
              </View>

              <View style={styles.tierActions}>
                {tier !== 'pro' && (
                  <Pressable
                    style={[styles.upgradeBtn, { backgroundColor: Colors.primary }]}
                    onPress={() => handleStripeAction('/api/stripe/checkout', { tier: 'pro' })}
                  >
                    <Text style={styles.upgradeBtnText}>
                      {tier === 'premium' ? 'Switch to Pro — £49/mo' : 'Upgrade to Pro — £49/mo'}
                    </Text>
                  </Pressable>
                )}
                {tier !== 'premium' && (
                  <Pressable
                    style={[styles.upgradeBtn, { backgroundColor: Colors.accent }]}
                    onPress={() => handleStripeAction('/api/stripe/checkout', { tier: 'premium' })}
                  >
                    <Text style={styles.upgradeBtnText}>Upgrade to Premium — £99/mo</Text>
                  </Pressable>
                )}
                <Pressable
                  style={[styles.manageBtn, { borderColor: theme.border }]}
                  onPress={() => handleStripeAction('/api/stripe/portal')}
                >
                  <Feather name="credit-card" size={16} color={Colors.primary} />
                  <Text style={[styles.manageBtnText, { color: Colors.primary }]}>Manage Billing</Text>
                </Pressable>
                <Pressable
                  style={[styles.manageBtn, { borderColor: theme.border }]}
                  onPress={() => router.push('/vendor/pricing')}
                >
                  <Feather name="layers" size={16} color={Colors.primary} />
                  <Text style={[styles.manageBtnText, { color: Colors.primary }]}>Compare All Plans</Text>
                </Pressable>
              </View>
            </View>

            {(dashboard?.recentInvoices?.length ?? 0) > 0 && (
              <View style={styles.sectionPad}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Recent Invoices</Text>
                {dashboard!.recentInvoices.map(inv => (
                  <View key={inv.id} style={[styles.invoiceRow, { borderColor: theme.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.invoiceDesc, { color: theme.text }]}>{inv.description}</Text>
                      <Text style={[styles.invoiceDate, { color: theme.textTertiary }]}>
                        {inv.paidAt ? new Date(inv.paidAt).toLocaleDateString() : 'Pending'}
                      </Text>
                    </View>
                    <Text style={[styles.invoiceAmount, { color: theme.text }]}>£{(inv.amount / 100).toFixed(2)}</Text>
                    <View style={[styles.invoiceStatus, { backgroundColor: inv.status === 'paid' ? Colors.success + '15' : '#F59E0B15' }]}>
                      <Text style={{ fontSize: 11, fontFamily: 'Inter_500Medium', color: inv.status === 'paid' ? Colors.success : '#F59E0B' }}>
                        {inv.status}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {activeTab === 'analytics' && (
          <View>
            <View style={styles.sectionPad}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Profile Views (Last 30 Days)</Text>
              <View style={styles.chartContainer}>
                {(dashboard?.analytics?.viewsByDay || []).length === 0 ? (
                  <View style={styles.emptyChart}>
                    <Feather name="bar-chart-2" size={32} color={theme.textTertiary} />
                    <Text style={[styles.emptyChartText, { color: theme.textSecondary }]}>No views data yet</Text>
                  </View>
                ) : (
                  <View style={styles.barChart}>
                    {dashboard!.analytics.viewsByDay.map((day, i) => (
                      <View key={i} style={styles.barCol}>
                        <Text style={[styles.barValue, { color: theme.textSecondary }]}>{day.count}</Text>
                        <View style={[styles.bar, { height: Math.max(4, (day.count / maxViewCount) * 120), backgroundColor: Colors.primary }]} />
                        <Text style={[styles.barLabel, { color: theme.textTertiary }]}>
                          {day.date.slice(8)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>

            <View style={styles.sectionPad}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Community Traffic</Text>
              {(dashboard?.analytics?.communityTraffic || []).length === 0 ? (
                <View style={styles.emptyChart}>
                  <Feather name="users" size={24} color={theme.textTertiary} />
                  <Text style={[styles.emptyChartText, { color: theme.textSecondary }]}>No community traffic yet</Text>
                </View>
              ) : (
                dashboard!.analytics.communityTraffic.map((ct, i) => (
                  <View key={i} style={styles.trafficRow}>
                    <Text style={[styles.trafficLabel, { color: theme.text }]}>{ct.communityName}</Text>
                    <View style={[styles.trafficBarBg, { backgroundColor: theme.surfaceSecondary }]}>
                      <View style={[styles.trafficBarFill, { width: `${(ct.count / maxCommunityCount) * 100}%`, backgroundColor: ct.color }]} />
                    </View>
                    <Text style={[styles.trafficCount, { color: theme.textSecondary }]}>{ct.count}</Text>
                  </View>
                ))
              )}
            </View>

            <View style={[styles.statsGrid, { paddingHorizontal: 20 }]}>
              <View style={[styles.statCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Feather name="eye" size={20} color={Colors.primary} />
                <Text style={[styles.statCardNumber, { color: theme.text }]}>{dashboard?.analytics?.views30d || 0}</Text>
                <Text style={[styles.statCardLabel, { color: theme.textSecondary }]}>Total Views</Text>
              </View>
              <View style={[styles.statCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Feather name="trending-up" size={20} color={Colors.success} />
                <Text style={[styles.statCardNumber, { color: theme.text }]}>{dashboard?.analytics?.views7d || 0}</Text>
                <Text style={[styles.statCardLabel, { color: theme.textSecondary }]}>This Week</Text>
              </View>
              <View style={[styles.statCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Feather name="check-circle" size={20} color={Colors.success} />
                <Text style={[styles.statCardNumber, { color: theme.text }]}>{dashboard?.analytics?.confirmations || 0}</Text>
                <Text style={[styles.statCardLabel, { color: theme.textSecondary }]}>Confirmations</Text>
              </View>
              <View style={[styles.statCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Feather name="star" size={20} color="#F59E0B" />
                <Text style={[styles.statCardNumber, { color: theme.text }]}>{(dashboard?.analytics?.rating || 0).toFixed(1)}</Text>
                <Text style={[styles.statCardLabel, { color: theme.textSecondary }]}>Rating</Text>
              </View>
            </View>
          </View>
        )}

        {activeTab === 'leads' && (
          <LeadsTab theme={theme} />
        )}

        {activeTab === 'boost' && (
          <View>
            <View style={styles.sectionPad}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Post an Announcement</Text>
              <Text style={[styles.sectionSubtext, { color: theme.textSecondary }]}>
                Share news, offers, or updates with the community
              </Text>

              <Pressable
                onPress={handleAiDraftAnnouncement}
                disabled={aiCopilotLoading}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  backgroundColor: theme.isDark ? 'rgba(240,140,106,0.12)' : '#FFF5F1',
                  borderWidth: 1,
                  borderColor: Colors.primary + '30',
                  borderRadius: 14,
                  padding: 16,
                  marginBottom: 12,
                }}
              >
                <View style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: Colors.primary + '18',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  {aiCopilotLoading ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  ) : (
                    <Feather name="zap" size={22} color={Colors.primary} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontFamily: 'Inter_600SemiBold', color: theme.text }}>
                    {aiCopilotLoading ? 'Writing your announcement...' : 'Let AI write it for you'}
                  </Text>
                  <Text style={{ fontSize: 12, fontFamily: 'Inter_400Regular', color: theme.textSecondary, marginTop: 2 }}>
                    Generate a ready-to-post announcement instantly
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color={Colors.primary} />
              </Pressable>

              <View style={[styles.announceCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <TextInput
                  style={[styles.announceInput, { color: theme.text, backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}
                  placeholder="Headline (e.g. 20% off this week!)"
                  placeholderTextColor={theme.textTertiary}
                  value={annoTitle}
                  onChangeText={setAnnoTitle}
                  maxLength={80}
                />
                <TextInput
                  style={[styles.announceInput, styles.announceBodyInput, { color: theme.text, backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}
                  placeholder="Tell the community more..."
                  placeholderTextColor={theme.textTertiary}
                  value={annoBody}
                  onChangeText={setAnnoBody}
                  multiline
                  maxLength={280}
                />
                <View style={styles.announceTypeRow}>
                  {(['update', 'promotion', 'offer'] as const).map(t => (
                    <Pressable
                      key={t}
                      style={[styles.announceTypeBtn, annoType === t && { backgroundColor: Colors.primary + '15', borderColor: Colors.primary }]}
                      onPress={() => setAnnoType(t)}
                    >
                      <Text style={[styles.announceTypeBtnText, { color: annoType === t ? Colors.primary : theme.textSecondary }]}>
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  style={[styles.announceInput, { color: theme.text, backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}
                  placeholder="Image URL (optional)"
                  placeholderTextColor={theme.textTertiary}
                  value={annoImageUrl}
                  onChangeText={setAnnoImageUrl}
                  autoCapitalize="none"
                  keyboardType="url"
                />
                <Text style={[{ fontSize: 12, fontFamily: 'Inter_500Medium', color: theme.textSecondary, marginBottom: 4 }]}>Call to Action</Text>
                <View style={styles.announceTypeRow}>
                  {([
                    { key: 'none', label: 'None' },
                    { key: 'book_now', label: 'Book Now' },
                    { key: 'learn_more', label: 'Learn More' },
                    { key: 'contact', label: 'Contact' },
                  ] as const).map(c => (
                    <Pressable
                      key={c.key}
                      style={[styles.announceTypeBtn, annoCta === c.key && { backgroundColor: Colors.primary + '15', borderColor: Colors.primary }]}
                      onPress={() => setAnnoCta(c.key)}
                    >
                      <Text style={[styles.announceTypeBtnText, { color: annoCta === c.key ? Colors.primary : theme.textSecondary }]}>
                        {c.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <Pressable
                  style={[styles.announcePostBtn, { opacity: annoPosting ? 0.6 : 1 }]}
                  onPress={handlePostAnnouncement}
                  disabled={annoPosting}
                >
                  <Feather name="send" size={16} color="#FFF" />
                  <Text style={styles.announcePostText}>{annoPosting ? 'Posting...' : 'Post Announcement'}</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.sectionPad}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Boost Your Visibility</Text>
              <Text style={[styles.sectionSubtext, { color: theme.textSecondary }]}>
                Get more clients with targeted promotions
              </Text>

              {BOOST_OPTIONS.map(boost => (
                <View key={boost.type} style={[styles.boostCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <View style={styles.boostHeader}>
                    <View style={[styles.boostIconBg, { backgroundColor: Colors.primary + '12' }]}>
                      <Feather name={boost.icon} size={20} color={Colors.primary} />
                    </View>
                    <View style={styles.boostInfo}>
                      <Text style={[styles.boostName, { color: theme.text }]}>{boost.name}</Text>
                      <Text style={[styles.boostDesc, { color: theme.textSecondary }]}>{boost.desc}</Text>
                    </View>
                  </View>
                  <View style={styles.boostFooter}>
                    <View>
                      <Text style={[styles.boostPrice, { color: theme.text }]}>{boost.price}</Text>
                      <Text style={[styles.boostDuration, { color: theme.textTertiary }]}>{boost.duration}</Text>
                    </View>
                    <Pressable
                      style={styles.boostBuyBtn}
                      onPress={() => handleStripeAction('/api/stripe/promotion', { type: boost.type })}
                    >
                      <Text style={styles.boostBuyText}>Buy Now</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>

            {(dashboard?.activePromotions?.length ?? 0) > 0 && (
              <View style={styles.sectionPad}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Active Promotions</Text>
                {dashboard!.activePromotions.map(promo => {
                  const boostInfo = BOOST_OPTIONS.find(b => b.type === promo.type);
                  return (
                    <View key={promo.id} style={[styles.activePromoCard, { backgroundColor: theme.surface, borderColor: Colors.primary + '30' }]}>
                      <View style={styles.activePromoHeader}>
                        <Feather name={boostInfo?.icon || 'zap'} size={16} color={Colors.primary} />
                        <Text style={[styles.activePromoName, { color: theme.text }]}>{boostInfo?.name || promo.type}</Text>
                        <View style={[styles.activePromoBadge, { backgroundColor: Colors.success + '15' }]}>
                          <Text style={{ fontSize: 11, fontFamily: 'Inter_600SemiBold', color: Colors.success }}>Active</Text>
                        </View>
                      </View>
                      <Text style={[styles.activePromoDate, { color: theme.textSecondary }]}>
                        Ends: {promo.endDate ? new Date(promo.endDate).toLocaleDateString() : 'N/A'}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  roiCard: {
    margin: 20,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  roiLabel: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 4,
  },
  roiValue: {
    fontSize: 40,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  roiSubtext: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
  },
  sectionPad: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 12,
  },
  sectionSubtext: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    marginBottom: 16,
    marginTop: -8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tierBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tierBadgeText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  scoreBar: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 6,
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  scoreText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  quickWinCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  quickWinContent: { flex: 1 },
  quickWinTip: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    marginBottom: 2,
  },
  quickWinImpact: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  quickWinBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    width: '47%' as any,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  statCardNumber: {
    fontSize: 24,
    fontFamily: 'Inter_700Bold',
  },
  statCardLabel: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  insightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  insightText: { flex: 1 },
  insightTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold', marginBottom: 2 },
  insightSub: { fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 17 },
  tierTable: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
  },
  tierTableHeader: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  tierTableHeaderText: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    textAlign: 'center',
  },
  tierTableRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  tierTableCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierCellText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  tierActions: {
    gap: 10,
  },
  upgradeBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  upgradeBtnText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
  manageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  manageBtnText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  invoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  invoiceDesc: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  invoiceDate: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  invoiceAmount: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  invoiceStatus: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  chartContainer: {
    minHeight: 160,
  },
  emptyChart: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyChartText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  barChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 160,
    paddingTop: 20,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barValue: {
    fontSize: 9,
    fontFamily: 'Inter_500Medium',
    marginBottom: 2,
  },
  bar: {
    width: '80%',
    borderRadius: 3,
    minHeight: 4,
  },
  barLabel: {
    fontSize: 8,
    fontFamily: 'Inter_400Regular',
    marginTop: 4,
  },
  trafficRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  trafficLabel: {
    width: 100,
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  trafficBarBg: {
    flex: 1,
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
  },
  trafficBarFill: {
    height: '100%',
    borderRadius: 6,
  },
  trafficCount: {
    width: 30,
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    textAlign: 'right',
  },
  boostCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  boostHeader: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  boostIconBg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boostInfo: { flex: 1 },
  boostName: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 2,
  },
  boostDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 18,
  },
  boostFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  boostPrice: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
  },
  boostDuration: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
  },
  boostBuyBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  boostBuyText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
  activePromoCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  activePromoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  activePromoName: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  activePromoBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  activePromoDate: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginLeft: 24,
  },
  announceCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  announceInput: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  announceBodyInput: {
    minHeight: 80,
    textAlignVertical: 'top' as const,
  },
  announceTypeRow: {
    flexDirection: 'row' as const,
    gap: 8,
  },
  announceTypeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  announceTypeBtnText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  announcePostBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: Colors.primary,
    height: 46,
    borderRadius: 12,
  },
  announcePostText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
});
