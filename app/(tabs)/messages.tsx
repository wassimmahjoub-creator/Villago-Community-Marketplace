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
} from 'react-native';
import { Image } from 'expo-image';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import Colors from '@/constants/colors';
import { apiRequest, getApiUrl, getAuthToken } from '@/lib/query-client';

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

function getConversationLabel(conv: Conversation, userId: string | undefined): { text: string; color: string; icon: string } | null {
  const isVendor = conv.vendorId === userId;
  const hoursSince = (Date.now() - new Date(conv.lastMessageAt).getTime()) / (1000 * 60 * 60);
  if (isVendor && conv.unreadCount > 0 && hoursSince < 24) {
    return { text: 'New Lead', color: Colors.success, icon: 'zap' };
  }
  if (!isVendor && conv.vendorBusinessName) {
    return { text: 'Vendor', color: Colors.primary, icon: 'briefcase' };
  }
  if (hoursSince > 168) {
    return { text: 'Inactive', color: '#9CA3AF', icon: 'clock' };
  }
  return null;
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

export default function InboxScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { isAuthenticated, currentUser } = useApp();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const [activeTab, setActiveTab] = useState<'messages' | 'notifications'>('messages');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);

  const { data, isLoading, refetch, isRefetching } = useQuery<{ conversations: Conversation[] }>({
    queryKey: ['/api/dm/conversations'],
    enabled: isAuthenticated,
    queryFn: () => apiRequest('GET', '/api/dm/conversations'),
    refetchInterval: 10000,
  });

  const conversations = data?.conversations || [];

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
        const myQuestions = questions.filter((q: any) => q.userId === currentUser?.id);
        for (const q of myQuestions) {
          if (q.replyCount > 0) {
            notifs.push({
              id: `reply-${q.id}`,
              type: 'reply',
              title: 'New replies to your question',
              body: `"${q.title}" has ${q.replyCount} ${q.replyCount === 1 ? 'reply' : 'replies'}`,
              icon: 'message-circle',
              iconColor: Colors.primary,
              route: '/community/[id]',
              routeParams: { id: q.id.toString() },
              createdAt: q.createdAt,
            });
          }
          if (q.isSolved) {
            notifs.push({
              id: `solved-${q.id}`,
              type: 'best_answer',
              title: 'Question resolved',
              body: `"${q.title}" has a best answer`,
              icon: 'check-circle',
              iconColor: Colors.success,
              route: '/community/[id]',
              routeParams: { id: q.id.toString() },
              createdAt: q.createdAt,
            });
          }
          if (q.upvoteCount > 0) {
            notifs.push({
              id: `upvote-${q.id}`,
              type: 'upvote',
              title: 'Your question got upvoted',
              body: `"${q.title}" received ${q.upvoteCount} ${q.upvoteCount === 1 ? 'upvote' : 'upvotes'}`,
              icon: 'arrow-up',
              iconColor: Colors.accent,
              route: '/community/[id]',
              routeParams: { id: q.id.toString() },
              createdAt: q.createdAt,
            });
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

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return d.toLocaleTimeString('en-CA', { hour: '2-digit', minute: '2-digit', hour12: true });
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return d.toLocaleDateString('en-CA', { weekday: 'short' });
    return d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
  };

  const renderConversation = useCallback(({ item }: { item: Conversation }) => (
    <Pressable
      style={({ pressed }) => [
        styles.convRow,
        { backgroundColor: theme.surface, borderColor: theme.border },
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
          <View style={[styles.avatarPlaceholder, { backgroundColor: Colors.primary + '20' }]}>
            <Feather name="user" size={20} color={Colors.primary} />
          </View>
        )}
        {item.unreadCount > 0 && (
          <View style={styles.unreadDot}>
            <Text style={styles.unreadDotText}>{item.unreadCount > 9 ? '9+' : item.unreadCount}</Text>
          </View>
        )}
      </View>
      <View style={styles.convInfo}>
        <View style={styles.convTop}>
          <Text style={[styles.convName, { color: theme.text }, item.unreadCount > 0 && styles.convNameBold]} numberOfLines={1}>
            {item.otherUserName}
          </Text>
          <Text style={[styles.convTime, { color: theme.textTertiary }]}>{formatTime(item.lastMessageAt)}</Text>
        </View>
        <View style={styles.convBottom}>
          <Text style={[styles.lastMsg, { color: item.unreadCount > 0 ? theme.text : theme.textSecondary, flex: 1 }]} numberOfLines={1}>
            {item.lastMessage || 'Start a conversation'}
          </Text>
          {(() => {
            const label = getConversationLabel(item, currentUser?.id);
            if (!label) return null;
            return (
              <View style={[styles.convLabel, { backgroundColor: label.color + '12' }]}>
                <Feather name={label.icon as any} size={10} color={label.color} />
                <Text style={[styles.convLabelText, { color: label.color }]}>{label.text}</Text>
              </View>
            );
          })()}
        </View>
      </View>
    </Pressable>
  ), [theme, currentUser?.id]);

  const renderNotification = ({ item }: { item: Notification }) => (
    <Pressable
      style={[styles.notifRow, { backgroundColor: theme.surface, borderColor: theme.border }]}
      onPress={() => {
        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (item.route && item.routeParams) {
          router.push({ pathname: item.route as any, params: item.routeParams });
        }
      }}
    >
      <View style={[styles.notifIcon, { backgroundColor: item.iconColor + '15' }]}>
        <Feather name={item.icon as any} size={18} color={item.iconColor} />
      </View>
      <View style={styles.notifContent}>
        <Text style={[styles.notifTitle, { color: theme.text }]}>{item.title}</Text>
        <Text style={[styles.notifBody, { color: theme.textSecondary }]} numberOfLines={2}>{item.body}</Text>
        <Text style={[styles.notifTime, { color: theme.textTertiary }]}>{formatTime(item.createdAt)}</Text>
      </View>
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Inbox</Text>
        <Pressable
          style={[styles.aiBtn, { backgroundColor: Colors.primary + '12' }]}
          onPress={() => router.push('/chat')}
        >
          <MaterialCommunityIcons name="creation" size={18} color={Colors.primary} />
          <Text style={[styles.aiBtnText, { color: Colors.primary }]}>AI</Text>
        </Pressable>
      </View>

      <View style={[styles.tabRow, { backgroundColor: theme.surface }]}>
        <Pressable
          style={[styles.tab, activeTab === 'messages' && styles.tabActive]}
          onPress={() => setActiveTab('messages')}
        >
          <Feather name="message-circle" size={16} color={activeTab === 'messages' ? Colors.primary : theme.textTertiary} />
          <Text style={[styles.tabText, { color: activeTab === 'messages' ? Colors.primary : theme.textTertiary }]}>Messages</Text>
          {conversations.some(c => c.unreadCount > 0) && <View style={styles.tabDot} />}
        </Pressable>
        <Pressable
          style={[styles.tab, activeTab === 'notifications' && styles.tabActive]}
          onPress={() => setActiveTab('notifications')}
        >
          <Feather name="bell" size={16} color={activeTab === 'notifications' ? Colors.primary : theme.textTertiary} />
          <Text style={[styles.tabText, { color: activeTab === 'notifications' ? Colors.primary : theme.textTertiary }]}>Activity</Text>
        </Pressable>
      </View>

      {!isAuthenticated ? (
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '12' }]}>
            <Feather name="lock" size={28} color={Colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Sign in to see your inbox</Text>
          <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            Messages and activity notifications will appear here
          </Text>
          <Pressable style={styles.signInBtn} onPress={() => router.push('/auth/login')}>
            <Text style={styles.signInBtnText}>Sign in</Text>
          </Pressable>
        </View>
      ) : activeTab === 'messages' ? (
        isLoading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : conversations.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '12' }]}>
              <Feather name="message-circle" size={32} color={Colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No messages yet</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              Tap "Message" on any vendor profile to start a private conversation
            </Text>
          </View>
        ) : (
          <FlatList
            data={conversations}
            renderItem={renderConversation}
            keyExtractor={item => item.id.toString()}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => {
                  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  refetch();
                }}
                tintColor={Colors.primary}
                colors={[Colors.primary]}
              />
            }
          />
        )
      ) : (
        notifLoading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: Colors.accent + '12' }]}>
              <Feather name="bell" size={32} color={Colors.accent} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No activity yet</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              When your posts get replies or upvotes, you'll be notified here
            </Text>
          </View>
        ) : (
          <FlatList
            data={notifications}
            renderItem={renderNotification}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={notifLoading}
                onRefresh={fetchNotifications}
                tintColor={Colors.primary}
                colors={[Colors.primary]}
              />
            }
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
  aiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  aiBtnText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  tabActive: {
    backgroundColor: Colors.primary + '12',
  },
  tabText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  tabDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  list: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 100 },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  avatarWrap: { position: 'relative' as const },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarPlaceholder: { width: 48, height: 48, borderRadius: 24, alignItems: 'center' as const, justifyContent: 'center' as const },
  unreadDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.primary,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  unreadDotText: { fontSize: 10, fontFamily: 'Inter_700Bold', color: '#FFF' },
  convInfo: { flex: 1 },
  convTop: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, marginBottom: 3 },
  convName: { fontSize: 15, fontFamily: 'Inter_500Medium', flexShrink: 1 },
  convNameBold: { fontFamily: 'Inter_700Bold' },
  convTime: { fontSize: 12, fontFamily: 'Inter_400Regular', marginLeft: 8 },
  lastMsg: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  convBottom: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6 },
  convLabel: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  convLabelText: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  notifIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginTop: 2,
  },
  notifContent: { flex: 1, gap: 3 },
  notifTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  notifBody: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  notifTime: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
  emptyState: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  emptySubtitle: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center' as const, lineHeight: 20 },
  signInBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  signInBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#FFF' },
});
