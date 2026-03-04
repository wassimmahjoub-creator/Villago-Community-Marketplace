import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/lib/theme';
import { VENDORS } from '@/lib/data';
import { VendorCard } from '@/components/VendorCard';
import Colors from '@/constants/colors';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  vendors?: typeof VENDORS;
}

const INITIAL_MESSAGES: Message[] = [
  {
    id: '1',
    text: "Hi! I'm Konekt AI. I can help you find trusted professionals from your community. What are you looking for today?",
    isUser: false,
  },
];

const QUICK_REPLIES = [
  'Find a lawyer near me',
  'Arabic-speaking doctor',
  'Tax help for newcomers',
];

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const generateResponse = (userMessage: string): Message => {
    const lower = userMessage.toLowerCase();
    let matchedVendors = VENDORS.filter(v => {
      return v.services.some(s => lower.includes(s.toLowerCase())) ||
        v.languages.some(l => lower.includes(l.toLowerCase())) ||
        v.title.toLowerCase().includes(lower) ||
        lower.includes(v.name.toLowerCase().split(' ')[0].toLowerCase());
    });

    if (matchedVendors.length === 0) {
      matchedVendors = VENDORS.slice(0, 2);
    } else {
      matchedVendors = matchedVendors.slice(0, 3);
    }

    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);

    if (lower.includes('lawyer') || lower.includes('legal') || lower.includes('immigration')) {
      return {
        id,
        text: `I found ${matchedVendors.length} professionals matching your request. Here are the top matches from your community:`,
        isUser: false,
        vendors: matchedVendors.length > 0 ? matchedVendors : [VENDORS[0]],
      };
    }

    if (lower.includes('doctor') || lower.includes('health') || lower.includes('medical')) {
      return {
        id,
        text: `Here are healthcare professionals who understand your cultural background:`,
        isUser: false,
        vendors: [VENDORS[1]],
      };
    }

    if (lower.includes('tax') || lower.includes('finance') || lower.includes('accounting')) {
      return {
        id,
        text: `I found financial professionals with experience serving newcomer communities:`,
        isUser: false,
        vendors: [VENDORS[2], VENDORS[5]],
      };
    }

    return {
      id,
      text: `Based on your request, here are some professionals I'd recommend. They all have strong community verification and cultural understanding:`,
      isUser: false,
      vendors: matchedVendors,
    };
  };

  const sendMessage = (text: string) => {
    if (!text.trim()) return;
    if (Platform.OS !== 'web') Haptics.selectionAsync();

    const userMsg: Message = {
      id: Date.now().toString(),
      text: text.trim(),
      isUser: true,
    };

    const currentMessages = [...messages, userMsg];
    setMessages(currentMessages);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const response = generateResponse(text);
      setMessages(prev => [...prev, response]);
      setIsTyping(false);
    }, 1200);
  };

  const renderMessage = ({ item }: { item: Message }) => {
    if (item.isUser) {
      return (
        <View style={styles.userMsgRow}>
          <View style={styles.userBubble}>
            <Text style={styles.userMsgText}>{item.text}</Text>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.aiMsgRow}>
        <View style={[styles.aiAvatar, { backgroundColor: Colors.accent + '15' }]}>
          <MaterialCommunityIcons name="robot-outline" size={18} color={Colors.accent} />
        </View>
        <View style={styles.aiContent}>
          <View style={[styles.aiBubble, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.aiMsgText, { color: theme.text }]}>{item.text}</Text>
          </View>
          {item.vendors && item.vendors.map(v => (
            <Pressable
              key={v.id}
              style={[styles.inlineVendor, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={() => router.push({ pathname: '/vendor/[id]', params: { id: v.id } })}
            >
              <View style={styles.inlineVendorTop}>
                <Text style={[styles.inlineVendorName, { color: theme.text }]}>{v.name}</Text>
                {v.isVerified && <MaterialCommunityIcons name="check-decagram" size={14} color={Colors.primary} />}
              </View>
              <Text style={[styles.inlineVendorTitle, { color: theme.textSecondary }]}>{v.title}</Text>
              <View style={styles.inlineVendorMeta}>
                <Feather name="star" size={12} color="#F59E0B" />
                <Text style={[styles.inlineVendorRating, { color: theme.text }]}>{v.rating}</Text>
                <View style={[styles.inlineMatchBadge, { backgroundColor: Colors.accent + '15' }]}>
                  <Text style={styles.inlineMatchText}>{v.matchScore}% match</Text>
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    );
  };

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
          <Text style={[styles.topBarTitle, { color: theme.text }]}>Konekt AI</Text>
          <View style={styles.onlineRow}>
            <View style={styles.onlineDot} />
            <Text style={[styles.onlineText, { color: Colors.success }]}>Online</Text>
          </View>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
        scrollEnabled={messages.length > 0}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        ListFooterComponent={
          isTyping ? (
            <View style={styles.aiMsgRow}>
              <View style={[styles.aiAvatar, { backgroundColor: Colors.accent + '15' }]}>
                <MaterialCommunityIcons name="robot-outline" size={18} color={Colors.accent} />
              </View>
              <View style={[styles.typingBubble, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={styles.typingDots}>
                  <View style={[styles.dot, { backgroundColor: theme.textTertiary }]} />
                  <View style={[styles.dot, { backgroundColor: theme.textTertiary, opacity: 0.6 }]} />
                  <View style={[styles.dot, { backgroundColor: theme.textTertiary, opacity: 0.3 }]} />
                </View>
              </View>
            </View>
          ) : null
        }
      />

      {messages.length <= 1 && !isTyping && (
        <View style={styles.quickReplies}>
          {QUICK_REPLIES.map(reply => (
            <Pressable
              key={reply}
              style={[styles.quickReply, { borderColor: Colors.primary + '40' }]}
              onPress={() => sendMessage(reply)}
            >
              <Text style={[styles.quickReplyText, { color: Colors.primary }]}>{reply}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <View style={[styles.inputBar, {
        paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 8),
        backgroundColor: theme.surface,
        borderTopColor: theme.border,
      }]}>
        <View style={[styles.inputContainer, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
          <TextInput
            style={[styles.input, { color: theme.text }]}
            placeholder="Type a message..."
            placeholderTextColor={theme.textTertiary}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={500}
          />
        </View>
        <Pressable
          style={[styles.sendButton, !input.trim() && { opacity: 0.5 }]}
          onPress={() => sendMessage(input)}
          disabled={!input.trim()}
        >
          <Feather name="send" size={18} color="#FFFFFF" />
        </Pressable>
      </View>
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
    maxWidth: '75%',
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
    maxWidth: '90%',
  },
  aiMsgText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    lineHeight: 20,
  },
  inlineVendor: {
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    maxWidth: '90%',
  },
  inlineVendorTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  inlineVendorName: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  inlineVendorTitle: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginBottom: 6,
  },
  inlineVendorMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inlineVendorRating: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    marginRight: 6,
  },
  inlineMatchBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  inlineMatchText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.accent,
  },
  typingBubble: {
    borderRadius: 18,
    borderTopLeftRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
  },
  typingDots: {
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  quickReplies: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  quickReply: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  quickReplyText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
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
});
