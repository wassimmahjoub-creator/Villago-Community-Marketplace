import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  ActivityIndicator,
  RefreshControl,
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
import { apiRequest } from '@/lib/query-client';

interface Conversation {
  id: number;
  seekerId: string;
  vendorId: string;
  lastMessageAt: string;
  otherUserName: string;
  otherUserAvatar: string | null;
  lastMessage: string | null;
  unreadCount: number;
}

export default function MessagesScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { isAuthenticated, currentUser } = useApp();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const { data, isLoading, refetch, isRefetching } = useQuery<{ conversations: Conversation[] }>({
    queryKey: ['/api/dm/conversations'],
    enabled: isAuthenticated,
    queryFn: () => apiRequest('GET', '/api/dm/conversations'),
    refetchInterval: 10000,
  });

  const conversations = data?.conversations || [];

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

  const renderItem = useCallback(({ item }: { item: Conversation }) => (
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
        <Text style={[styles.lastMsg, { color: item.unreadCount > 0 ? theme.text : theme.textSecondary }]} numberOfLines={1}>
          {item.lastMessage || 'Start a conversation'}
        </Text>
      </View>
    </Pressable>
  ), [theme]);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Messages</Text>
        <Pressable
          style={[styles.aiBtn, { backgroundColor: Colors.primary + '12' }]}
          onPress={() => router.push('/chat')}
        >
          <MaterialCommunityIcons name="creation" size={18} color={Colors.primary} />
          <Text style={[styles.aiBtnText, { color: Colors.primary }]}>VillaGo AI</Text>
        </Pressable>
      </View>

      {!isAuthenticated ? (
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '12' }]}>
            <Feather name="lock" size={28} color={Colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Sign in to message</Text>
          <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            Create an account to start conversations with professionals
          </Text>
          <Pressable style={styles.signInBtn} onPress={() => router.push('/auth/login')}>
            <Text style={styles.signInBtnText}>Sign in</Text>
          </Pressable>
        </View>
      ) : isLoading ? (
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
            Find a professional and tap "Message" to start a conversation
          </Text>
          <Pressable style={styles.discoverBtn} onPress={() => router.push('/(tabs)/search')}>
            <Feather name="search" size={16} color="#FFF" />
            <Text style={styles.discoverBtnText}>Find professionals</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={conversations}
          renderItem={renderItem}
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
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  aiBtnText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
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
  avatarWrap: { position: 'relative' },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarPlaceholder: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  unreadDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDotText: { fontSize: 10, fontFamily: 'Inter_700Bold', color: '#FFF' },
  convInfo: { flex: 1 },
  convTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 },
  convName: { fontSize: 15, fontFamily: 'Inter_500Medium', flexShrink: 1 },
  convNameBold: { fontFamily: 'Inter_700Bold' },
  convTime: { fontSize: 12, fontFamily: 'Inter_400Regular', marginLeft: 8 },
  lastMsg: { fontSize: 13, fontFamily: 'Inter_400Regular' },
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
  discoverBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  discoverBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#FFF' },
  signInBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  signInBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#FFF' },
});
