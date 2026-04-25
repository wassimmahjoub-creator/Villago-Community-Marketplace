import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import Colors from '@/constants/colors';
import { apiRequest, queryClient } from '@/lib/query-client';

interface DirectMessage {
  id: number;
  conversationId: number;
  senderId: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export default function DMScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { currentUser } = useApp();
  const [input, setInput] = useState('');
  const flatListRef = useRef<FlatList>(null);
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const { data, isLoading } = useQuery<{ messages: DirectMessage[] }>({
    queryKey: ['/api/dm/conversations', id, 'messages'],
    queryFn: () => apiRequest('GET', `/api/dm/conversations/${id}/messages`),
    refetchInterval: 3000,
    enabled: !!id,
  });

  const msgs = data?.messages || [];

  const sendMutation = useMutation({
    mutationFn: (content: string) => apiRequest('POST', `/api/dm/conversations/${id}/messages`, { content }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/dm/conversations', id, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dm/conversations'] });
    },
  });

  const handleSend = () => {
    const text = input.trim();
    if (!text || sendMutation.isPending) return;
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setInput('');
    sendMutation.mutate(text);
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const renderMessage = ({ item, index }: { item: DirectMessage; index: number }) => {
    const isMine = item.senderId === currentUser?.id;
    const prevMsg = msgs[index - 1];
    const showTime = !prevMsg || new Date(item.createdAt).getTime() - new Date(prevMsg.createdAt).getTime() > 5 * 60 * 1000;

    return (
      <View>
        {showTime && (
          <Text style={[styles.timeLabel, { color: theme.textTertiary }]}>{formatTime(item.createdAt)}</Text>
        )}
        <View style={[styles.msgRow, isMine && styles.msgRowMine]}>
          <View style={[
            styles.bubble,
            isMine ? [styles.bubbleMine, { backgroundColor: Colors.primary }] : [styles.bubbleTheirs, { backgroundColor: theme.surface, borderColor: theme.border }],
          ]}>
            <Text style={[styles.bubbleText, { color: isMine ? '#FFF' : theme.text }]}>{item.content}</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Feather name="arrow-left" size={22} color={theme.text} />
        </Pressable>
        <View style={styles.headerCenter}>
          <View style={[styles.headerAvatar, { backgroundColor: Colors.primary + '20' }]}>
            <Feather name="user" size={18} color={Colors.primary} />
          </View>
          <Text style={[styles.headerName, { color: theme.text }]} numberOfLines={1}>{name || 'Conversation'}</Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {isLoading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator color={Colors.primary} />
          </View>
        ) : msgs.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '12' }]}>
              <Feather name="message-circle" size={28} color={Colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No messages yet</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>Say hello to start the conversation</Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={msgs}
            renderItem={renderMessage}
            keyExtractor={item => item.id.toString()}
            contentContainerStyle={[styles.messagesList, { paddingBottom: 12 }]}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          />
        )}

        <View style={[styles.inputBar, { backgroundColor: theme.surface, borderTopColor: theme.border, paddingBottom: insets.bottom + 8 }]}>
          <TextInput
            style={[styles.input, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
            placeholder="Type a message..."
            placeholderTextColor={theme.textTertiary}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={1000}
            onSubmitEditing={handleSend}
          />
          <Pressable
            style={[styles.sendBtn, { backgroundColor: input.trim() ? Colors.primary : theme.surfaceSecondary }]}
            onPress={handleSend}
            disabled={!input.trim() || sendMutation.isPending}
          >
            {sendMutation.isPending ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Feather name="send" size={18} color={input.trim() ? '#FFF' : theme.textTertiary} />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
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
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, justifyContent: 'center' },
  headerAvatar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  headerName: { fontSize: 16, fontFamily: 'Inter_600SemiBold', flexShrink: 1 },
  loadingState: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyIcon: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  emptySubtitle: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  messagesList: { paddingHorizontal: 16, paddingTop: 16 },
  timeLabel: { fontSize: 11, fontFamily: 'Inter_400Regular', textAlign: 'center', marginVertical: 8 },
  msgRow: { flexDirection: 'row', marginBottom: 4 },
  msgRowMine: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '75%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  bubbleMine: { borderBottomRightRadius: 4 },
  bubbleTheirs: { borderWidth: 1, borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 15, fontFamily: 'Inter_400Regular', lineHeight: 21 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    borderWidth: 1,
    maxHeight: 120,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
