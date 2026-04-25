import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TextInput,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import Colors from '@/constants/colors';
import { apiRequest, getApiUrl, getAuthToken } from '@/lib/query-client';

const PRIMARY = Colors.primary;

interface Conversation {
  id: number;
  seekerId: string;
  vendorId: string;
  lastMessageAt: string;
  otherUserName: string;
  otherUserAvatar: string | null;
  lastMessage: string | null;
  unreadCount: number;
  vendorBusinessName?: string | null;
}

interface Notification {
  id: string;
  type: 'reply' | 'upvote' | 'best_answer' | 'event_reminder';
  title: string;
  body: string;
  icon: string;
  iconColor: string;
  route?: string;
  routeParams?: Record<string, string>;
  createdAt: string;
}

function formatTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'now';
  if (diffMins < 60) return `${diffMins}m`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return d.toLocaleDateString('en-GB', { weekday: 'short' });
  return d.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
}

export default function InboxScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { isAuthenticated, currentUser } = useApp();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const [activeTab, setActiveTab] = useState<'messages' | 'notifications'>('messages');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, refetch, isRefetching } = useQuery<{ conversations: Conversation[] }>({
    queryKey: ['/api/dm/conversations'],
    enabled: isAuthenticated,
    queryFn: () => apiRequest('GET', '/api/dm/conversations'),
    refetchInterval: 10000,
  });

  const conversations = data?.conversations || [];
  const filtered = searchQuery
    ? conversations.filter(c =>
        (c.otherUserName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.vendorBusinessName || '').toLowerCase().includes(searchQuery.toLowerCase())
      )
    : conversations;

  const totalUnread = conversations.reduce((s, c) => s + (c.unreadCount || 0), 0);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    setNotifLoading(true);
    try {
      const token = await getAuthToken();
      if (!token) return;
      const base = getApiUrl();
      const questionsRes = await globalThis.fetch(new URL('/api/community/questions?sort=recent', base).toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const questions = questionsRes.ok ? await questionsRes.json() : [];
      const notifs: Notification[] = [];
      if (Array.isArray(questions)) {
        const myQs = questions.filter((q: any) => q.userId === currentUser?.id);
        for (const q of myQs) {
          if (q.replyCount > 0) {
            notifs.push({ id: `reply-${q.id}`, type: 'reply', title: 'New replies to your question', body: `"${q.title}" has ${q.replyCount} ${q.replyCount === 1 ? 'reply' : 'replies'}`, icon: 'message-circle', iconColor: PRIMARY, route: '/community/[id]', routeParams: { id: q.id.toString() }, createdAt: q.createdAt });
          }
          if (q.isSolved) {
            notifs.push({ id: `solved-${q.id}`, type: 'best_answer', title: 'Question resolved', body: `"${q.title}" has a best answer`, icon: 'check-circle', iconColor: Colors.success, route: '/community/[id]', routeParams: { id: q.id.toString() }, createdAt: q.createdAt });
          }
          if (q.upvoteCount > 0) {
            notifs.push({ id: `upvote-${q.id}`, type: 'upvote', title: 'Your question got upvoted', body: `"${q.title}" received ${q.upvoteCount} upvotes`, icon: 'arrow-up', iconColor: Colors.accent, route: '/community/[id]', routeParams: { id: q.id.toString() }, createdAt: q.createdAt });
          }
        }
      }
      notifs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setNotifications(notifs);
    } catch {}
    setNotifLoading(false);
  }, [isAuthenticated, currentUser?.id]);

  useEffect(() => {
    if (activeTab === 'notifications') fetchNotifications();
  }, [activeTab, fetchNotifications]);

  // ─── Not signed in ────────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface }]}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Inbox</Text>
        </View>
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: PRIMARY + '12' }]}>
            <Feather name="message-circle" size={32} color={PRIMARY} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Sign in to see your inbox</Text>
          <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            Messages and activity notifications will appear here
          </Text>
          <Pressable style={[styles.signInBtn, { backgroundColor: PRIMARY }]} onPress={() => router.push('/auth/login')}>
            <Text style={styles.signInBtnText}>Sign in</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>

      {/* ─── HEADER ───────────────────────────────────────────────────────── */}
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Inbox</Text>
        <View style={styles.headerRight}>
          {totalUnread > 0 && (
            <View style={[styles.headerBadge, { backgroundColor: PRIMARY }]}>
              <Text style={styles.headerBadgeText}>{totalUnread > 9 ? '9+' : totalUnread}</Text>
            </View>
          )}
          <Pressable
            style={[styles.headerBtn, { backgroundColor: theme.surfaceSecondary }]}
            onPress={() => router.push('/chat')}
          >
            <Feather name="cpu" size={18} color={PRIMARY} />
          </Pressable>
          <Pressable style={[styles.headerBtn, { backgroundColor: theme.surfaceSecondary }]}>
            <Feather name="edit-2" size={16} color={theme.textSecondary} />
          </Pressable>
        </View>
      </View>

      {/* ─── SEARCH ───────────────────────────────────────────────────────── */}
      <View style={[styles.searchWrap, { backgroundColor: theme.surface }]}>
        <View style={[styles.searchBar, { backgroundColor: theme.surfaceSecondary }]}>
          <Feather name="search" size={16} color={theme.textTertiary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search messages…"
            placeholderTextColor={theme.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Feather name="x" size={16} color={theme.textTertiary} />
            </Pressable>
          )}
        </View>
      </View>

      {/* ─── TABS ─────────────────────────────────────────────────────────── */}
      <View style={[styles.tabRow, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        {(['messages', 'notifications'] as const).map(tab => (
          <Pressable
            key={tab}
            style={[styles.tab, activeTab === tab && { borderBottomColor: PRIMARY }]}
            onPress={() => setActiveTab(tab)}
          >
            {tab === 'messages' ? (
              <Feather name="message-circle" size={16} color={activeTab === tab ? PRIMARY : theme.textTertiary} />
            ) : (
              <Feather name="bell" size={16} color={activeTab === tab ? PRIMARY : theme.textTertiary} />
            )}
            <Text style={[styles.tabText, { color: activeTab === tab ? PRIMARY : theme.textTertiary }]}>
              {tab === 'messages' ? 'Messages' : 'Activity'}
            </Text>
            {tab === 'messages' && totalUnread > 0 && <View style={[styles.tabDot, { backgroundColor: PRIMARY }]} />}
          </Pressable>
        ))}
      </View>

      {/* ─── MESSAGES TAB ─────────────────────────────────────────────────── */}
      {activeTab === 'messages' ? (
        isLoading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color={PRIMARY} />
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={item => item.id.toString()}
            contentContainerStyle={[styles.list, conversations.length === 0 && { flex: 1 }]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); refetch(); }}
                tintColor={PRIMARY}
                colors={[PRIMARY]}
              />
            }
            ListHeaderComponent={
              <>
                {/* VillaGo AI pinned thread */}
                <Pressable
                  style={[styles.aiThread, { backgroundColor: theme.surface, borderColor: PRIMARY + '25' }]}
                  onPress={() => router.push('/chat')}
                >
                  <View style={styles.aiAvatar}>
                    <Feather name="cpu" size={22} color="#FFF" />
                  </View>
                  <View style={styles.threadInfo}>
                    <View style={styles.threadTop}>
                      <View style={styles.aiNameRow}>
                        <Text style={[styles.threadName, { color: theme.text }]}>VillaGo AI</Text>
                        <View style={[styles.aiBadge, { backgroundColor: PRIMARY }]}>
                          <Text style={styles.aiBadgeText}>AI</Text>
                        </View>
                      </View>
                      <Text style={[styles.threadTime, { color: PRIMARY }]}>Always on</Text>
                    </View>
                    <Text style={[styles.threadMsg, { color: theme.textSecondary }]} numberOfLines={1}>
                      Find professionals, translate documents, get advice…
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={PRIMARY + '60'} />
                </Pressable>

                {/* Quick ask chips */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={styles.chipsContent}>
                  {['Find a lawyer', 'Book appointment', 'Translate document', 'Find events nearby', 'Immigration help'].map(chip => (
                    <Pressable
                      key={chip}
                      style={[styles.chip, { backgroundColor: theme.surface, borderColor: PRIMARY + '30' }]}
                      onPress={() => router.push('/chat')}
                    >
                      <Text style={[styles.chipText, { color: PRIMARY }]}>{chip}</Text>
                    </Pressable>
                  ))}
                </ScrollView>

                {filtered.length > 0 && (
                  <Text style={[styles.sectionLabel, { color: theme.textTertiary }]}>DIRECT MESSAGES</Text>
                )}
              </>
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <View style={[styles.emptyIcon, { backgroundColor: PRIMARY + '12' }]}>
                  <Feather name="message-circle" size={32} color={PRIMARY} />
                </View>
                <Text style={[styles.emptyTitle, { color: theme.text }]}>No messages yet</Text>
                <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                  Tap "Message" on any vendor profile to start a conversation
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isVendor = item.vendorId === currentUser?.id;
              const isUnread = item.unreadCount > 0;
              const isNewLead = isVendor && isUnread;
              return (
                <Pressable
                  style={({ pressed }) => [
                    styles.threadRow,
                    { backgroundColor: theme.surface },
                    isUnread && { borderLeftWidth: 3, borderLeftColor: PRIMARY },
                    pressed && { opacity: 0.85 },
                  ]}
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push({ pathname: '/dm/[id]', params: { id: item.id.toString(), name: item.otherUserName } });
                  }}
                >
                  <View style={styles.avatarWrap}>
                    {item.otherUserAvatar ? (
                      <Image source={{ uri: item.otherUserAvatar }} style={styles.avatar} />
                    ) : (
                      <View style={[styles.avatarPlaceholder, { backgroundColor: PRIMARY + '20' }]}>
                        <Text style={[styles.avatarInitial, { color: PRIMARY }]}>
                          {(item.otherUserName || '?').charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}
                    <View style={[styles.onlineDot, { backgroundColor: '#22C55E', borderColor: theme.surface }]} />
                  </View>
                  <View style={styles.threadInfo}>
                    <View style={styles.threadTop}>
                      <Text style={[styles.threadName, { color: theme.text }, isUnread && styles.threadNameBold]} numberOfLines={1}>
                        {item.vendorBusinessName || item.otherUserName}
                      </Text>
                      <Text style={[styles.threadTime, { color: isUnread ? PRIMARY : theme.textTertiary, fontFamily: isUnread ? 'Inter_700Bold' : 'Inter_400Regular' }]}>
                        {formatTime(item.lastMessageAt)}
                      </Text>
                    </View>
                    <View style={styles.threadBottom}>
                      <Text
                        style={[styles.threadMsg, { color: isUnread ? theme.text : theme.textSecondary, fontFamily: isUnread ? 'Inter_500Medium' : 'Inter_400Regular', flex: 1 }]}
                        numberOfLines={1}
                      >
                        {item.lastMessage || 'Start a conversation'}
                      </Text>
                      {isNewLead && (
                        <View style={[styles.leadBadge, { backgroundColor: Colors.success + '15' }]}>
                          <Feather name="zap" size={10} color={Colors.success} />
                          <Text style={[styles.leadBadgeText, { color: Colors.success }]}>New lead</Text>
                        </View>
                      )}
                      {isUnread && !isNewLead && (
                        <View style={[styles.unreadCount, { backgroundColor: PRIMARY }]}>
                          <Text style={styles.unreadCountText}>{item.unreadCount > 9 ? '9+' : item.unreadCount}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </Pressable>
              );
            }}
          />
        )
      ) : (
        /* ─── NOTIFICATIONS TAB ──────────────────────────────────────────── */
        notifLoading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color={PRIMARY} />
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: Colors.accent + '12' }]}>
              <Feather name="bell" size={32} color={Colors.accent} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No activity yet</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              When your posts get replies or upvotes, you'll see them here
            </Text>
          </View>
        ) : (
          <FlatList
            data={notifications}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={notifLoading} onRefresh={fetchNotifications} tintColor={PRIMARY} colors={[PRIMARY]} />
            }
            renderItem={({ item }) => (
              <Pressable
                style={[styles.notifRow, { backgroundColor: theme.surface }]}
                onPress={() => {
                  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  if (item.route && item.routeParams) {
                    router.push({ pathname: item.route as any, params: item.routeParams });
                  }
                }}
              >
                <View style={[styles.notifIcon, { backgroundColor: item.iconColor + '15' }]}>
                  <Feather name={item.icon as any} size={20} color={item.iconColor} />
                </View>
                <View style={styles.notifContent}>
                  <Text style={[styles.notifTitle, { color: theme.text }]}>{item.title}</Text>
                  <Text style={[styles.notifBody, { color: theme.textSecondary }]} numberOfLines={2}>{item.body}</Text>
                  <Text style={[styles.notifTime, { color: theme.textTertiary }]}>{formatTime(item.createdAt)}</Text>
                </View>
                <Feather name="chevron-right" size={16} color={theme.textTertiary} />
              </Pressable>
            )}
          />
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 28, fontFamily: 'Inter_700Bold' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  headerBadgeText: { fontSize: 11, fontFamily: 'Inter_700Bold', color: '#FFF' },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: { paddingHorizontal: 16, paddingVertical: 10 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 20,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular' },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  tabDot: { width: 6, height: 6, borderRadius: 3 },
  list: { paddingTop: 8, paddingBottom: 100, paddingHorizontal: 0 },
  sectionLabel: {
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.8,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },

  // AI thread
  aiThread: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  aiAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  aiNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  aiBadge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  aiBadgeText: { fontSize: 9, fontFamily: 'Inter_700Bold', color: '#FFF' },

  // Chips
  chipsScroll: { marginTop: 12 },
  chipsContent: { paddingHorizontal: 16, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontFamily: 'Inter_500Medium' },

  // Thread row
  threadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F3F4F6',
  },
  threadInfo: { flex: 1, minWidth: 0 },
  threadTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 },
  threadName: { fontSize: 15, fontFamily: 'Inter_500Medium', flex: 1 },
  threadNameBold: { fontFamily: 'Inter_700Bold' },
  threadTime: { fontSize: 12, marginLeft: 8 },
  threadBottom: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  threadMsg: { fontSize: 13 },
  leadBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  leadBadgeText: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  unreadCount: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  unreadCountText: { fontSize: 10, fontFamily: 'Inter_700Bold', color: '#FFF' },

  // Avatars
  avatarWrap: { position: 'relative' as const, flexShrink: 0 },
  avatar: { width: 52, height: 52, borderRadius: 26 },
  avatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },

  // Notification row
  notifRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F3F4F6',
  },
  notifIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    flexShrink: 0,
  },
  notifContent: { flex: 1, gap: 3 },
  notifTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  notifBody: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  notifTime: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },

  // Empty / sign-in
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  emptySubtitle: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 20 },
  signInBtn: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  signInBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#FFF' },
});
