import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
  Animated as RNAnimated,
  RefreshControl,
} from 'react-native';
import { fetch } from 'expo/fetch';
import { Audio } from 'expo-av';
import { Image } from 'expo-image';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import { getApiUrl, getAuthToken, apiRequest } from '@/lib/query-client';
import Colors from '@/constants/colors';

interface VendorResult {
  id: string;
  name: string;
  businessName: string | null;
  services: string[];
  languages: string[];
  rating: number;
  reviewCount: number;
  locationAddress: string | null;
  newcomerFriendly: boolean;
  communityConfirmations: number;
  photoUrl: string | null;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  vendors?: VendorResult[];
  feedback?: 'up' | 'down' | null;
  dbId?: number;
}

interface DMConversation {
  id: number;
  seekerId: string;
  vendorId: string;
  lastMessageAt: string;
  otherUserName: string;
  otherUserAvatar: string | null;
  lastMessage: string | null;
  unreadCount: number;
}

let messageCounter = 0;
function generateUniqueId(): string {
  messageCounter++;
  return `msg-${Date.now()}-${messageCounter}-${Math.random().toString(36).substr(2, 9)}`;
}

const QUICK_REPLIES = [
  'Find a lawyer near me',
  'Arabic-speaking doctor',
  'Tax help for newcomers',
  'Halal restaurants nearby',
];

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { isAuthenticated } = useApp();
  const [activeTab, setActiveTab] = useState<'ai' | 'messages'>('ai');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [showTyping, setShowTyping] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [dmConversations, setDmConversations] = useState<DMConversation[]>([]);
  const [dmLoading, setDmLoading] = useState(false);
  const [dmRefreshing, setDmRefreshing] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const pulseAnim = useRef(new RNAnimated.Value(1)).current;
  const cursorOpacity = useRef(new RNAnimated.Value(1)).current;
  const cursorAnimRef = useRef<RNAnimated.CompositeAnimation | null>(null);
  const inputRef = useRef<TextInput>(null);
  const isStreamingRef = useRef(false);
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const dmFetchedRef = useRef(false);

  const fetchDMConversations = useCallback(async (showLoading = false) => {
    if (!isAuthenticated) return;
    if (showLoading) setDmLoading(true);
    try {
      const res = await apiRequest('GET', '/api/dm/conversations');
      const data = await res.json();
      setDmConversations(data.conversations || []);
    } catch {} finally {
      setDmLoading(false);
      setDmRefreshing(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (activeTab === 'messages' && isAuthenticated && !dmFetchedRef.current) {
      dmFetchedRef.current = true;
      fetchDMConversations(true);
    }
  }, [activeTab, isAuthenticated, fetchDMConversations]);

  const totalUnread = dmConversations.reduce((sum, c) => sum + c.unreadCount, 0);

  const formatDMTime = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return d.toLocaleTimeString('en-CA', { hour: '2-digit', minute: '2-digit', hour12: true });
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return d.toLocaleDateString('en-CA', { weekday: 'short' });
    return d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
  };

  const startPulse = () => {
    RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(pulseAnim, { toValue: 1.3, duration: 600, useNativeDriver: true }),
        RNAnimated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    ).start();
  };

  const stopPulse = () => {
    pulseAnim.stopAnimation();
    pulseAnim.setValue(1);
  };

  // Blinking cursor while streaming
  React.useEffect(() => {
    isStreamingRef.current = isStreaming;
    if (isStreaming) {
      cursorOpacity.setValue(1);
      const anim = RNAnimated.loop(
        RNAnimated.sequence([
          RNAnimated.timing(cursorOpacity, { toValue: 0, duration: 500, useNativeDriver: true }),
          RNAnimated.timing(cursorOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        ])
      );
      cursorAnimRef.current = anim;
      anim.start();
    } else {
      cursorAnimRef.current?.stop();
      cursorOpacity.setValue(0);
    }
    return () => { cursorAnimRef.current?.stop(); };
  }, [isStreaming]);

  const webMediaRecorderRef = useRef<MediaRecorder | null>(null);
  const webChunksRef = useRef<Blob[]>([]);

  const handleMicPress = async () => {
    if (isStreaming || isTranscribing) return;

    if (isRecording) {
      await stopRecording();
      return;
    }

    if (Platform.OS === 'web') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        startWebRecording(stream);
      } catch {
        return;
      }
      return;
    }

    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') return;
      await startNativeRecording();
    } catch (err) {
      console.error('Mic permission error:', err);
    }
  };

  const startWebRecording = (stream: MediaStream) => {
    webChunksRef.current = [];
    const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) webChunksRef.current.push(e.data);
    };
    mediaRecorder.start();
    webMediaRecorderRef.current = mediaRecorder;
    setIsRecording(true);
    startPulse();
  };

  const startNativeRecording = async () => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setIsRecording(true);
      startPulse();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (err) {
      console.error('Recording start error:', err);
    }
  };

  const stopRecording = async () => {
    stopPulse();
    setIsRecording(false);
    setIsTranscribing(true);
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const baseUrl = getApiUrl();
      const token = await getAuthToken();
      const formData = new FormData();

      if (Platform.OS === 'web') {
        const recorder = webMediaRecorderRef.current;
        if (!recorder) { setIsTranscribing(false); return; }

        const blob = await new Promise<Blob>((resolve) => {
          recorder.onstop = () => {
            resolve(new Blob(webChunksRef.current, { type: 'audio/webm' }));
          };
          recorder.stop();
          recorder.stream.getTracks().forEach(t => t.stop());
        });

        webMediaRecorderRef.current = null;
        formData.append('audio', blob, 'recording.webm');
      } else {
        if (!recordingRef.current) { setIsTranscribing(false); return; }
        await recordingRef.current.stopAndUnloadAsync();
        const uri = recordingRef.current.getURI();
        recordingRef.current = null;

        if (!uri) { setIsTranscribing(false); return; }
        await Audio.setAudioModeAsync({ allowsRecordingIOS: false });

        const { File: ExpoFile } = await import('expo-file-system');
        const file = new ExpoFile(uri);
        formData.append('audio', file as any);
      }

      const uploadFetch = Platform.OS === 'web' ? globalThis.fetch : (await import('expo/fetch')).fetch;
      const res = await uploadFetch(`${baseUrl}api/ai/transcribe`, {
        method: 'POST',
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: formData,
      });

      if (!res.ok) throw new Error(`Transcription failed: ${res.status}`);

      const data = await res.json();
      if (data.text && data.text.trim()) {
        handleSend(data.text.trim());
      }
    } catch (err) {
      console.error('Transcription error:', err);
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleSend = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;
    if (Platform.OS !== 'web') Haptics.selectionAsync();

    setInput('');

    const currentMessages = [...messages];

    const userMessage: Message = {
      id: generateUniqueId(),
      role: 'user',
      content: trimmed,
    };

    setMessages(prev => [...prev, userMessage]);
    setIsStreaming(true);
    setShowTyping(true);

    if (!isAuthenticated) {
      setShowTyping(false);
      setMessages(prev => [...prev, {
        id: generateUniqueId(),
        role: 'assistant',
        content: "Please sign in to use VillaGo AI. I can help you find trusted professionals from your community once you're logged in.",
      }]);
      setIsStreaming(false);
      return;
    }

    let fullContent = '';
    let assistantAdded = false;
    let assistantId = '';
    let foundVendors: VendorResult[] = [];

    try {
      const baseUrl = getApiUrl();
      const token = await getAuthToken();

      const chatHistory = [
        ...currentMessages.map(m => ({ role: m.role, content: m.content })),
        { role: 'user', content: trimmed },
      ];

      const response = await fetch(`${baseUrl}api/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          messages: chatHistory,
          conversationId,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6);
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);

            if (parsed.conversationId && !conversationId) {
              setConversationId(parsed.conversationId);
            }

            if (parsed.vendors) {
              foundVendors = parsed.vendors;
            }

            if (parsed.messageId) {
              setMessages(prev => {
                const updated = [...prev];
                const lastIdx = updated.length - 1;
                if (updated[lastIdx]?.role === 'assistant') {
                  updated[lastIdx] = { ...updated[lastIdx], dbId: parsed.messageId };
                }
                return updated;
              });
            }

            if (parsed.content) {
              fullContent += parsed.content;

              if (!assistantAdded) {
                setShowTyping(false);
                assistantId = generateUniqueId();
                setMessages(prev => [...prev, {
                  id: assistantId,
                  role: 'assistant',
                  content: fullContent,
                  vendors: foundVendors.length > 0 ? foundVendors : undefined,
                }]);
                assistantAdded = true;
              } else {
                setMessages(prev => {
                  const updated = [...prev];
                  const lastIdx = updated.length - 1;
                  updated[lastIdx] = {
                    ...updated[lastIdx],
                    content: fullContent,
                    vendors: foundVendors.length > 0 ? foundVendors : updated[lastIdx].vendors,
                  };
                  return updated;
                });
              }
            }

            if (parsed.error) {
              throw new Error(parsed.error);
            }
          } catch (e) {
            if (e instanceof SyntaxError) continue;
            throw e;
          }
        }
      }

      if (!assistantAdded && foundVendors.length > 0) {
        setShowTyping(false);
        setMessages(prev => [...prev, {
          id: generateUniqueId(),
          role: 'assistant',
          content: `I found ${foundVendors.length} professionals matching your request:`,
          vendors: foundVendors,
        }]);
      }
    } catch (error) {
      console.error("Chat error:", error);
      setShowTyping(false);
      if (!assistantAdded) {
        setMessages(prev => [...prev, {
          id: generateUniqueId(),
          role: 'assistant',
          content: "I'm having trouble connecting right now. Please try again in a moment.",
        }]);
      }
    } finally {
      setIsStreaming(false);
      setShowTyping(false);
    }
  };

  const handleFeedback = async (messageId: string, feedback: 'up' | 'down') => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();

    setMessages(prev => prev.map(m =>
      m.id === messageId ? { ...m, feedback } : m
    ));

    try {
      const msg = messages.find(m => m.id === messageId);
      if (msg?.dbId) {
        await apiRequest('POST', '/api/ai/feedback', {
          messageId: msg.dbId,
          feedback,
        });
      }
    } catch {
    }
  };

  const renderVendorCard = (vendor: VendorResult) => (
    <Pressable
      key={vendor.id}
      style={[styles.vendorCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
      onPress={() => router.push({ pathname: '/vendor/[id]', params: { id: vendor.id } })}
    >
      <View style={styles.vendorCardTop}>
        <View style={{ flex: 1 }}>
          <View style={styles.vendorNameRow}>
            <Text style={[styles.vendorName, { color: theme.text }]} numberOfLines={1}>
              {vendor.businessName || vendor.name}
            </Text>
            {vendor.communityConfirmations > 0 && (
              <MaterialCommunityIcons name="check-decagram" size={14} color={Colors.primary} />
            )}
          </View>
          <Text style={[styles.vendorServices, { color: theme.textSecondary }]} numberOfLines={1}>
            {vendor.services?.slice(0, 2).join(' · ') || 'Professional Services'}
          </Text>
        </View>
        <View style={styles.vendorRatingBadge}>
          <Feather name="star" size={11} color="#F59E0B" />
          <Text style={styles.vendorRating}>{vendor.rating?.toFixed(1) || '0.0'}</Text>
        </View>
      </View>

      <View style={styles.vendorMeta}>
        {vendor.languages && vendor.languages.length > 0 && (
          <View style={[styles.metaChip, { backgroundColor: Colors.primary + '12' }]}>
            <Feather name="globe" size={10} color={Colors.primary} />
            <Text style={[styles.metaChipText, { color: Colors.primary }]}>
              {vendor.languages.slice(0, 2).join(', ')}
            </Text>
          </View>
        )}
        {vendor.communityConfirmations > 0 && (
          <View style={[styles.metaChip, { backgroundColor: Colors.accent + '12' }]}>
            <Feather name="users" size={10} color={Colors.accent} />
            <Text style={[styles.metaChipText, { color: Colors.accent }]}>
              {vendor.communityConfirmations} confirmed
            </Text>
          </View>
        )}
        {vendor.newcomerFriendly && (
          <View style={[styles.metaChip, { backgroundColor: Colors.secondary + '12' }]}>
            <Feather name="heart" size={10} color={Colors.secondary} />
            <Text style={[styles.metaChipText, { color: Colors.secondary }]}>Newcomer friendly</Text>
          </View>
        )}
      </View>

      <View style={styles.vendorAction}>
        <Text style={[styles.vendorActionText, { color: Colors.primary }]}>View Profile</Text>
        <Feather name="chevron-right" size={14} color={Colors.primary} />
      </View>
    </Pressable>
  );

  const renderMessage = ({ item }: { item: Message }) => {
    if (item.role === 'user') {
      return (
        <View style={styles.userMsgRow}>
          <View style={styles.userBubble}>
            <Text style={styles.userMsgText}>{item.content}</Text>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.aiMsgRow}>
        <View style={[styles.aiAvatar, { backgroundColor: Colors.primary + '15' }]}>
          <MaterialCommunityIcons name="creation" size={18} color={Colors.primary} />
        </View>
        <View style={styles.aiContent}>
          <View style={[styles.aiBubble, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.aiMsgText, { color: theme.text }]}>
              {item.content}
              {isStreaming && messages[messages.length - 1]?.id === item.id && (
                <RNAnimated.Text style={[styles.aiMsgText, { color: Colors.primary, opacity: cursorOpacity }]}>{'|'}</RNAnimated.Text>
              )}
            </Text>
          </View>

          {item.vendors && item.vendors.length > 0 && (
            <View style={styles.vendorList}>
              {item.vendors.map(renderVendorCard)}
            </View>
          )}

          {item.role === 'assistant' && item.content.length > 0 && (
            <View style={styles.feedbackRow}>
              <Text style={[styles.feedbackLabel, { color: theme.textTertiary }]}>Helpful?</Text>
              <Pressable
                onPress={() => handleFeedback(item.id, 'up')}
                style={[styles.feedbackBtn, item.feedback === 'up' && { backgroundColor: Colors.primary + '15' }]}
              >
                <Feather
                  name="thumbs-up"
                  size={14}
                  color={item.feedback === 'up' ? Colors.primary : theme.textTertiary}
                />
              </Pressable>
              <Pressable
                onPress={() => handleFeedback(item.id, 'down')}
                style={[styles.feedbackBtn, item.feedback === 'down' && { backgroundColor: '#EF444415' }]}
              >
                <Feather
                  name="thumbs-down"
                  size={14}
                  color={item.feedback === 'down' ? '#EF4444' : theme.textTertiary}
                />
              </Pressable>
            </View>
          )}
        </View>
      </View>
    );
  };

  const reversedMessages = [...messages].reverse();

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={theme.text} />
        </Pressable>
        <View style={styles.topBarCenter}>
          <Text style={[styles.topBarTitle, { color: theme.text }]}>
            {activeTab === 'ai' ? 'VillaGo AI' : 'Messages'}
          </Text>
          {activeTab === 'ai' && (
            <View style={styles.onlineRow}>
              <View style={styles.onlineDot} />
              <Text style={[styles.onlineText, { color: Colors.success }]}>Online</Text>
            </View>
          )}
        </View>
        <View style={{ width: 40 }} />
      </View>

      <View style={[styles.tabBar, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable
          style={[styles.tab, activeTab === 'ai' && styles.tabActive, activeTab === 'ai' && { borderBottomColor: Colors.primary }]}
          onPress={() => { setActiveTab('ai'); if (Platform.OS !== 'web') Haptics.selectionAsync(); }}
        >
          <MaterialCommunityIcons name="creation" size={16} color={activeTab === 'ai' ? Colors.primary : theme.textTertiary} />
          <Text style={[styles.tabText, { color: activeTab === 'ai' ? Colors.primary : theme.textTertiary }]}>AI Assistant</Text>
        </Pressable>
        <Pressable
          style={[styles.tab, activeTab === 'messages' && styles.tabActive, activeTab === 'messages' && { borderBottomColor: Colors.primary }]}
          onPress={() => { setActiveTab('messages'); if (Platform.OS !== 'web') Haptics.selectionAsync(); }}
        >
          <Feather name="message-circle" size={16} color={activeTab === 'messages' ? Colors.primary : theme.textTertiary} />
          <Text style={[styles.tabText, { color: activeTab === 'messages' ? Colors.primary : theme.textTertiary }]}>Messages</Text>
          {totalUnread > 0 && (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>{totalUnread > 9 ? '9+' : totalUnread}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {activeTab === 'messages' ? (
        !isAuthenticated ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '12' }]}>
              <Feather name="lock" size={28} color={Colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>Sign in to message</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              Create an account to start conversations with professionals
            </Text>
            <Pressable style={styles.dmSignInBtn} onPress={() => router.push('/auth/login')}>
              <Text style={styles.dmSignInBtnText}>Sign in</Text>
            </Pressable>
          </View>
        ) : dmLoading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : dmConversations.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '12' }]}>
              <Feather name="message-circle" size={32} color={Colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No messages yet</Text>
            <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
              Find a professional and tap "Message" to start a conversation
            </Text>
            <Pressable style={styles.dmDiscoverBtn} onPress={() => router.push('/(tabs)/search')}>
              <Feather name="search" size={16} color="#FFF" />
              <Text style={styles.dmDiscoverBtnText}>Find professionals</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={dmConversations}
            keyExtractor={item => item.id.toString()}
            contentContainerStyle={styles.dmList}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={dmRefreshing}
                onRefresh={() => { setDmRefreshing(true); fetchDMConversations(); }}
                tintColor={Colors.primary}
                colors={[Colors.primary]}
              />
            }
            renderItem={({ item }) => (
              <Pressable
                style={({ pressed }) => [
                  styles.dmRow,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                  pressed && { opacity: 0.85 },
                ]}
                onPress={() => {
                  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push({ pathname: '/dm/[id]', params: { id: item.id.toString(), name: item.otherUserName } });
                }}
              >
                <View style={styles.dmAvatarWrap}>
                  {item.otherUserAvatar ? (
                    <Image source={{ uri: item.otherUserAvatar }} style={styles.dmAvatar} />
                  ) : (
                    <View style={[styles.dmAvatarPlaceholder, { backgroundColor: Colors.primary + '20' }]}>
                      <Feather name="user" size={20} color={Colors.primary} />
                    </View>
                  )}
                  {item.unreadCount > 0 && (
                    <View style={styles.dmUnreadDot}>
                      <Text style={styles.dmUnreadDotText}>{item.unreadCount > 9 ? '9+' : item.unreadCount}</Text>
                    </View>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.dmTop}>
                    <Text style={[styles.dmName, { color: theme.text }, item.unreadCount > 0 && { fontFamily: 'Inter_700Bold' as const }]} numberOfLines={1}>
                      {item.otherUserName}
                    </Text>
                    <Text style={[styles.dmTime, { color: theme.textTertiary }]}>{formatDMTime(item.lastMessageAt)}</Text>
                  </View>
                  <Text style={[styles.dmLastMsg, { color: item.unreadCount > 0 ? theme.text : theme.textSecondary }]} numberOfLines={1}>
                    {item.lastMessage || 'Start a conversation'}
                  </Text>
                </View>
              </Pressable>
            )}
          />
        )
      ) : messages.length === 0 && !showTyping ? (
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '12' }]}>
            <MaterialCommunityIcons name="creation" size={40} color={Colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            How can I help you today?
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            I can help you find trusted professionals from your community. Just describe what you need.
          </Text>
          <View style={styles.quickReplies}>
            {QUICK_REPLIES.map(reply => (
              <Pressable
                key={reply}
                style={[styles.quickReply, { borderColor: Colors.primary + '40', backgroundColor: theme.surface }]}
                onPress={() => handleSend(reply)}
              >
                <Feather name="search" size={13} color={Colors.primary} style={{ marginRight: 6 }} />
                <Text style={[styles.quickReplyText, { color: Colors.primary }]}>{reply}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : (
        <FlatList
          data={reversedMessages}
          renderItem={renderMessage}
          keyExtractor={item => item.id}
          inverted={messages.length > 0}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          scrollEnabled={messages.length > 0}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            showTyping ? (
              <View style={styles.aiMsgRow}>
                <View style={[styles.aiAvatar, { backgroundColor: Colors.primary + '15' }]}>
                  <MaterialCommunityIcons name="creation" size={18} color={Colors.primary} />
                </View>
                <View style={[styles.typingBubble, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <ActivityIndicator size="small" color={Colors.primary} />
                  <Text style={[styles.typingText, { color: theme.textSecondary }]}>Thinking...</Text>
                </View>
              </View>
            ) : null
          }
        />
      )}

      {activeTab === 'ai' ? (
        <View style={[styles.inputBar, {
          paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 8),
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
        }]}>
          {isRecording ? (
            <View style={styles.recordingBar}>
              <RNAnimated.View style={[styles.recordingDot, { transform: [{ scale: pulseAnim }] }]} />
              <Text style={[styles.recordingText, { color: Colors.error }]}>Recording...</Text>
              <Pressable style={styles.recordingStopBtn} onPress={stopRecording}>
                <Feather name="square" size={18} color="#FFFFFF" />
              </Pressable>
            </View>
          ) : (
            <>
              <Pressable
                style={[styles.micButton, { backgroundColor: isTranscribing ? Colors.primary + '20' : theme.surfaceSecondary }]}
                onPress={handleMicPress}
                disabled={isStreaming || isTranscribing}
              >
                {isTranscribing ? (
                  <ActivityIndicator size="small" color={Colors.primary} />
                ) : (
                  <Feather name="mic" size={20} color={Colors.primary} />
                )}
              </Pressable>
              <View style={[styles.inputContainer, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
                <TextInput
                  ref={inputRef}
                  style={[styles.input, { color: theme.text }]}
                  placeholder={isTranscribing ? "Transcribing..." : "Ask VillaGo AI anything..."}
                  placeholderTextColor={theme.textTertiary}
                  value={input}
                  onChangeText={setInput}
                  multiline
                  maxLength={500}
                  blurOnSubmit={false}
                  editable={!isStreaming && !isTranscribing}
                />
              </View>
              <Pressable
                style={[styles.sendButton, (!input.trim() || isStreaming || isTranscribing) && { opacity: 0.5 }]}
                onPress={() => {
                  handleSend(input);
                  inputRef.current?.focus();
                }}
                disabled={!input.trim() || isStreaming || isTranscribing}
              >
                <Feather name="send" size={18} color="#FFFFFF" />
              </Pressable>
            </>
          )}
        </View>
      ) : null}
    </KeyboardAvoidingView>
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
  topBarCenter: {
    flex: 1,
    alignItems: 'center',
  },
  topBarTitle: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
  },
  onlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.success,
  },
  onlineText: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  quickReplies: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  quickReply: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  quickReplyText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  messagesList: {
    padding: 16,
    paddingBottom: 8,
  },
  userMsgRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 12,
  },
  userBubble: {
    backgroundColor: Colors.primary,
    borderRadius: 18,
    borderBottomRightRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxWidth: '75%' as any,
  },
  userMsgText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#FFFFFF',
    lineHeight: 20,
  },
  aiMsgRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 8,
  },
  aiAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  aiContent: {
    flex: 1,
    gap: 8,
  },
  aiBubble: {
    borderRadius: 18,
    borderTopLeftRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    maxWidth: '90%' as any,
  },
  aiMsgText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    lineHeight: 20,
  },
  vendorList: {
    gap: 8,
    maxWidth: '90%' as any,
  },
  vendorCard: {
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
  },
  vendorCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  vendorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  vendorName: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  vendorServices: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  vendorRatingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  vendorRating: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: '#92400E',
  },
  vendorMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  metaChipText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  vendorAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
  },
  vendorActionText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '90%' as any,
  },
  feedbackLabel: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    marginRight: 2,
  },
  feedbackBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 18,
    borderTopLeftRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
  },
  typingText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  inputContainer: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 100,
  },
  input: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    maxHeight: 80,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  micButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  recordingBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  recordingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.error,
  },
  recordingText: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  recordingStopBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {},
  tabText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  tabBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabBadgeText: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
  },
  dmList: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 100,
  },
  dmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  dmAvatarWrap: {
    position: 'relative',
  },
  dmAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  dmAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dmUnreadDot: {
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
  dmUnreadDotText: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
  },
  dmTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  dmName: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    flexShrink: 1,
  },
  dmTime: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginLeft: 8,
  },
  dmLastMsg: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  dmSignInBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  dmSignInBtnText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
  dmDiscoverBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  dmDiscoverBtnText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
});
