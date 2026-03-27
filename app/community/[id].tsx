import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  TextInput,
  ActivityIndicator,
  useColorScheme,
  Alert,
  KeyboardAvoidingView,
  Image,
  Switch,
} from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/store';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

type Question = {
  id: number;
  userId: string;
  title: string;
  description: string;
  category: string;
  communityName: string | null;
  authorName: string;
  authorReputation: number;
  authorBestAnswers: number;
  isAnonymous: boolean;
  isSolved: boolean;
  imageUrl: string | null;
  upvoteCount: number;
  replyCount: number;
  hasUpvoted: boolean;
  hasBookmarked: boolean;
  createdAt: string;
};

type Reply = {
  id: number;
  userId: string;
  content: string;
  authorName: string;
  authorReputation: number;
  authorBestAnswers: number;
  isAnonymous: boolean;
  isBestAnswer: boolean;
  upvoteCount: number;
  hasUpvoted: boolean;
  createdAt: string;
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  return `${weeks}w ago`;
}

const CATEGORY_LABELS: Record<string, string> = {
  legal: 'Legal', health: 'Health', finance: 'Finance', food_catering: 'Food & Catering',
  education: 'Education', housing: 'Housing', immigration: 'Immigration',
  business: 'Business', technology: 'Technology', other: 'Other',
};

export default function QuestionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const theme = isDark ? Colors.dark : Colors.light;
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const webBottomInset = Platform.OS === 'web' ? 34 : 0;

  const { isAuthenticated, currentUser } = useApp();
  const inputRef = useRef<TextInput>(null);

  const [question, setQuestion] = useState<Question | null>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [replyAnonymous, setReplyAnonymous] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [showReportMenu, setShowReportMenu] = useState<number | null>(null);
  const [aiAnswer, setAiAnswer] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [showAiAnswer, setShowAiAnswer] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [threadSummary, setThreadSummary] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      const [qRes, rRes] = await Promise.all([
        globalThis.fetch(new URL(`/api/community/questions/${id}`, getApiUrl()).toString(), { headers }),
        globalThis.fetch(new URL(`/api/community/questions/${id}/replies`, getApiUrl()).toString(), { headers }),
      ]);

      if (qRes.ok) setQuestion(await qRes.json());
      if (rRes.ok) setReplies(await rRes.json());
      if (token) {
        try {
          const fRes = await globalThis.fetch(new URL(`/api/community/questions/${id}/follow-status`, getApiUrl()).toString(), { headers });
          if (fRes.ok) {
            const fData = await fRes.json();
            setIsFollowing(fData.following);
          }
        } catch {}
      }
    } catch (err) {
      console.error('Fetch question error:', err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const fetchThreadSummary = async () => {
    setSummaryLoading(true);
    try {
      const token = await getAuthToken();
      if (!token) return;
      const res = await globalThis.fetch(new URL(`/api/ai/thread-summary/${id}`, getApiUrl()).toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.summary) setThreadSummary(json.summary);
      }
    } catch {} finally {
      setSummaryLoading(false);
    }
  };

  const handleUpvoteQuestion = async () => {
    if (!isAuthenticated || !question) return;
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const token = await getAuthToken();
      const res = await globalThis.fetch(new URL(`/api/community/questions/${id}/upvote`, getApiUrl()).toString(), {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const { upvoted } = await res.json();
        setQuestion(prev => prev ? { ...prev, hasUpvoted: upvoted, upvoteCount: upvoted ? prev.upvoteCount + 1 : prev.upvoteCount - 1 } : prev);
      }
    } catch {}
  };

  const handleFollowToggle = async () => {
    if (!isAuthenticated) return;
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const token = await getAuthToken();
      const res = await globalThis.fetch(new URL(`/api/community/questions/${id}/follow`, getApiUrl()).toString(), {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setIsFollowing(data.following);
      }
    } catch {}
  };

  const handleBookmark = async () => {
    if (!isAuthenticated || !question) return;
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const token = await getAuthToken();
      const res = await globalThis.fetch(new URL(`/api/community/questions/${id}/bookmark`, getApiUrl()).toString(), {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const { bookmarked } = await res.json();
        setQuestion(prev => prev ? { ...prev, hasBookmarked: bookmarked } : prev);
      }
    } catch {}
  };

  const handleUpvoteReply = async (replyId: number) => {
    if (!isAuthenticated) return;
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const token = await getAuthToken();
      const res = await globalThis.fetch(new URL(`/api/community/replies/${replyId}/upvote`, getApiUrl()).toString(), {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const { upvoted } = await res.json();
        setReplies(prev => prev.map(r =>
          r.id === replyId ? { ...r, hasUpvoted: upvoted, upvoteCount: upvoted ? r.upvoteCount + 1 : r.upvoteCount - 1 } : r
        ));
      }
    } catch {}
  };

  const handleMarkBestAnswer = async (replyId: number) => {
    if (!isAuthenticated) return;
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      const token = await getAuthToken();
      const res = await globalThis.fetch(
        new URL(`/api/community/questions/${id}/best-answer/${replyId}`, getApiUrl()).toString(),
        { method: 'PUT', headers: { Authorization: `Bearer ${token}` } },
      );
      if (res.ok) fetchData();
    } catch {}
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || isSending) return;
    setIsSending(true);
    try {
      const token = await getAuthToken();
      const res = await globalThis.fetch(new URL(`/api/community/questions/${id}/replies`, getApiUrl()).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content: replyText.trim(), isAnonymous: replyAnonymous }),
      });
      if (res.ok) {
        setReplyText('');
        setReplyAnonymous(false);
        fetchData();
      }
    } catch {}
    finally { setIsSending(false); }
  };

  const handleGetAiAnswer = async () => {
    if (!question || aiLoading) return;
    setAiLoading(true);
    try {
      const token = await getAuthToken();
      const res = await globalThis.fetch(new URL('/api/ai/community-answer', getApiUrl()).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: question.title,
          description: question.description,
          category: question.category,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.answer) {
          setAiAnswer(data.answer);
          setShowAiAnswer(true);
          if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      }
    } catch {}
    finally { setAiLoading(false); }
  };

  const handleReport = async (questionId?: number, replyId?: number) => {
    if (!isAuthenticated) return;
    try {
      const token = await getAuthToken();
      await globalThis.fetch(new URL('/api/community/report', getApiUrl()).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ questionId, replyId, reason: 'Inappropriate content' }),
      });
      if (Platform.OS === 'web') {
        alert('Report submitted. Thank you.');
      } else {
        Alert.alert('Reported', 'Thank you for helping keep the community safe.');
      }
    } catch {}
    setShowReportMenu(null);
  };

  const isQuestionAuthor = question && currentUser && question.userId === currentUser.id;

  const renderReply = ({ item }: { item: Reply }) => (
    <View style={[
      styles.replyCard,
      { backgroundColor: theme.surface, borderColor: item.isBestAnswer ? Colors.success : theme.border },
      item.isBestAnswer && { borderWidth: 2 },
    ]}>
      {item.isBestAnswer && (
        <View style={[styles.bestAnswerBanner, { backgroundColor: Colors.success + '12' }]}>
          <Ionicons name="checkmark-circle" size={14} color={Colors.success} />
          <Text style={[styles.bestAnswerText, { color: Colors.success }]}>Best Answer</Text>
        </View>
      )}
      <View style={styles.replyHeader}>
        <View style={[styles.replyAvatar, { backgroundColor: Colors.accent + '20' }]}>
          <Text style={[styles.replyAvatarLetter, { color: Colors.accent }]}>
            {item.authorName[0]?.toUpperCase() || '?'}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.authorNameRow}>
            <Text style={[styles.replyAuthor, { color: theme.text }]}>{item.authorName}</Text>
            {item.authorReputation > 0 && (
              <View style={[styles.repBadge, { backgroundColor: item.authorReputation >= 10 ? Colors.accent + '15' : theme.surfaceSecondary }]}>
                <Ionicons name="star" size={10} color={item.authorReputation >= 10 ? Colors.accent : theme.textTertiary} />
                <Text style={[styles.repText, { color: item.authorReputation >= 10 ? Colors.accent : theme.textTertiary }]}>{item.authorReputation}</Text>
              </View>
            )}
            {item.authorReputation >= 10 && (
              <View style={[styles.helpfulBadge, { backgroundColor: Colors.accent + '15' }]}>
                <Text style={[styles.helpfulText, { color: Colors.accent }]}>Helpful</Text>
              </View>
            )}
          </View>
          <Text style={[styles.replyTime, { color: theme.textTertiary }]}>{timeAgo(item.createdAt)}</Text>
        </View>
        <View style={styles.replyActions}>
          {isQuestionAuthor && !item.isBestAnswer && (
            <Pressable
              style={[styles.bestAnswerBtn, { borderColor: Colors.success }]}
              onPress={() => handleMarkBestAnswer(item.id)}
            >
              <Ionicons name="checkmark" size={14} color={Colors.success} />
            </Pressable>
          )}
          <Pressable onPress={() => setShowReportMenu(showReportMenu === item.id ? null : item.id)}>
            <Feather name="more-horizontal" size={18} color={theme.textTertiary} />
          </Pressable>
        </View>
      </View>
      {showReportMenu === item.id && (
        <Pressable
          style={[styles.reportOption, { backgroundColor: theme.surfaceSecondary }]}
          onPress={() => handleReport(undefined, item.id)}
        >
          <Feather name="flag" size={14} color={Colors.error} />
          <Text style={[styles.reportText, { color: Colors.error }]}>Report</Text>
        </Pressable>
      )}
      <Text style={[styles.replyContent, { color: theme.text }]}>{item.content}</Text>
      <Pressable style={styles.replyUpvoteRow} onPress={() => handleUpvoteReply(item.id)}>
        <Ionicons
          name={item.hasUpvoted ? 'arrow-up-circle' : 'arrow-up-circle-outline'}
          size={18}
          color={item.hasUpvoted ? Colors.primary : theme.textTertiary}
        />
        <Text style={[styles.replyUpvoteCount, { color: item.hasUpvoted ? Colors.primary : theme.textTertiary }]}>
          {item.upvoteCount}
        </Text>
      </Pressable>
    </View>
  );

  const renderHeader = () => {
    if (!question) return null;
    return (
      <View style={styles.questionSection}>
        <View style={styles.questionHeaderRow}>
          <View style={[styles.authorAvatar, { backgroundColor: Colors.primary + '20' }]}>
            <Text style={[styles.authorAvatarLetter, { color: Colors.primary }]}>
              {question.authorName[0]?.toUpperCase() || '?'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.authorNameRow}>
              <Text style={[styles.questionAuthor, { color: theme.text }]}>{question.authorName}</Text>
              {question.authorReputation > 0 && (
                <View style={[styles.repBadge, { backgroundColor: question.authorReputation >= 10 ? Colors.accent + '15' : theme.surfaceSecondary }]}>
                  <Ionicons name="star" size={10} color={question.authorReputation >= 10 ? Colors.accent : theme.textTertiary} />
                  <Text style={[styles.repText, { color: question.authorReputation >= 10 ? Colors.accent : theme.textTertiary }]}>{question.authorReputation}</Text>
                </View>
              )}
              {question.authorReputation >= 10 && (
                <View style={[styles.helpfulBadge, { backgroundColor: Colors.accent + '15' }]}>
                  <Text style={[styles.helpfulText, { color: Colors.accent }]}>Helpful</Text>
                </View>
              )}
            </View>
            <Text style={[styles.questionTime, { color: theme.textTertiary }]}>{timeAgo(question.createdAt)}</Text>
          </View>
          <Pressable onPress={() => handleReport(question.id)}>
            <Feather name="flag" size={18} color={theme.textTertiary} />
          </Pressable>
        </View>

        <Text style={[styles.questionTitleFull, { color: theme.text }]}>{question.title}</Text>
        <Text style={[styles.questionDescFull, { color: theme.textSecondary }]}>{question.description}</Text>

        {question.imageUrl && (
          <Image
            source={{ uri: question.imageUrl.startsWith('/') ? new URL(question.imageUrl, getApiUrl()).toString() : question.imageUrl }}
            style={styles.questionDetailImage}
            resizeMode="cover"
          />
        )}

        <View style={styles.tagRow}>
          {question.communityName && (
            <View style={[styles.tag, { backgroundColor: Colors.primary + '15' }]}>
              <Text style={[styles.tagText, { color: Colors.primary }]}>{question.communityName}</Text>
            </View>
          )}
          <View style={[styles.tag, { backgroundColor: theme.surfaceSecondary }]}>
            <Text style={[styles.tagText, { color: theme.textSecondary }]}>{CATEGORY_LABELS[question.category] || question.category}</Text>
          </View>
          {question.isSolved && (
            <View style={[styles.tag, { backgroundColor: Colors.success + '15' }]}>
              <Ionicons name="checkmark-circle" size={12} color={Colors.success} />
              <Text style={[styles.tagText, { color: Colors.success }]}>Solved</Text>
            </View>
          )}
        </View>

        <View style={styles.questionActions}>
          <Pressable style={styles.actionBtn} onPress={handleUpvoteQuestion}>
            <Ionicons
              name={question.hasUpvoted ? 'arrow-up-circle' : 'arrow-up-circle-outline'}
              size={22}
              color={question.hasUpvoted ? Colors.primary : theme.textTertiary}
            />
            <Text style={[styles.actionCount, { color: question.hasUpvoted ? Colors.primary : theme.textTertiary }]}>
              {question.upvoteCount}
            </Text>
          </Pressable>
          <View style={styles.actionBtn}>
            <Ionicons name="chatbubble-outline" size={20} color={theme.textTertiary} />
            <Text style={[styles.actionCount, { color: theme.textTertiary }]}>{question.replyCount}</Text>
          </View>
          <Pressable style={styles.actionBtn} onPress={handleBookmark}>
            <Ionicons
              name={question.hasBookmarked ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={question.hasBookmarked ? Colors.primary : theme.textTertiary}
            />
          </Pressable>
          {isAuthenticated && question.userId !== currentUser?.id && (
            <Pressable
              style={[styles.followBtn, isFollowing && { backgroundColor: Colors.primary + '15', borderColor: Colors.primary }]}
              onPress={handleFollowToggle}
            >
              <Feather name={isFollowing ? 'bell' : 'bell-off'} size={14} color={isFollowing ? Colors.primary : theme.textTertiary} />
              <Text style={[styles.followBtnText, { color: isFollowing ? Colors.primary : theme.textTertiary }]}>
                {isFollowing ? 'Following' : 'Follow'}
              </Text>
            </Pressable>
          )}
        </View>

        {isAuthenticated && !showAiAnswer && !question.isSolved && (
          <Pressable
            style={[styles.aiHelpBtn, { backgroundColor: Colors.primary + '10', borderColor: Colors.primary + '25' }]}
            onPress={handleGetAiAnswer}
            disabled={aiLoading}
          >
            {aiLoading ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Ionicons name="sparkles" size={16} color={Colors.primary} />
            )}
            <Text style={[styles.aiHelpText, { color: Colors.primary }]}>
              {aiLoading ? 'Generating answer...' : 'Get instant AI answer'}
            </Text>
          </Pressable>
        )}

        {showAiAnswer && !!aiAnswer && (
          <View style={[styles.aiAnswerCard, { backgroundColor: Colors.primary + '08', borderColor: Colors.primary + '25' }]}>
            <View style={styles.aiAnswerHeader}>
              <Ionicons name="sparkles" size={14} color={Colors.primary} />
              <Text style={[styles.aiAnswerLabel, { color: Colors.primary }]}>AI Answer</Text>
            </View>
            <Text style={[styles.aiAnswerContent, { color: theme.text }]}>{aiAnswer}</Text>
            <View style={[styles.aiDisclaimer, { backgroundColor: theme.surfaceSecondary }]}>
              <Feather name="info" size={12} color={theme.textTertiary} />
              <Text style={[styles.aiDisclaimerText, { color: theme.textTertiary }]}>
                AI-generated. Community members may have more specific advice.
              </Text>
            </View>
          </View>
        )}

        {replies.length >= 2 && isAuthenticated && (
          <View style={{ marginHorizontal: 16, marginBottom: 12 }}>
            {threadSummary ? (
              <View style={{ backgroundColor: Colors.primary + '08', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: Colors.primary + '15' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <Feather name="zap" size={14} color={Colors.primary} />
                  <Text style={{ fontSize: 13, fontFamily: 'Inter_600SemiBold', color: theme.text }}>AI Summary</Text>
                </View>
                <Text style={{ fontSize: 13, fontFamily: 'Inter_400Regular', color: theme.textSecondary, lineHeight: 20 }}>{threadSummary}</Text>
              </View>
            ) : (
              <Pressable
                onPress={fetchThreadSummary}
                disabled={summaryLoading}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10, backgroundColor: Colors.primary + '08', borderWidth: 1, borderColor: Colors.primary + '15' }}
              >
                {summaryLoading ? (
                  <ActivityIndicator size="small" color={Colors.primary} />
                ) : (
                  <Feather name="zap" size={14} color={Colors.primary} />
                )}
                <Text style={{ fontSize: 13, fontFamily: 'Inter_500Medium', color: Colors.primary }}>
                  {summaryLoading ? 'Summarizing discussion...' : 'Summarize this thread with AI'}
                </Text>
              </Pressable>
            )}
          </View>
        )}

        <View style={[styles.repliesDivider, { borderTopColor: theme.border }]}>
          <Text style={[styles.repliesTitle, { color: theme.text }]}>
            {replies.length} {replies.length === 1 ? 'Reply' : 'Replies'}
          </Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={24} color={theme.text} />
          </Pressable>
          <Text style={[styles.topBarTitle, { color: theme.text }]}>Question</Text>
          <View style={{ width: 32 }} />
        </View>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.topBarTitle, { color: theme.text }]}>Question</Text>
        <View style={{ width: 32 }} />
      </View>

      <FlatList
        data={replies}
        keyExtractor={item => item.id.toString()}
        renderItem={renderReply}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={{ paddingBottom: 100 + webBottomInset }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.noReplies}>
            <Text style={[styles.noRepliesText, { color: theme.textTertiary }]}>
              No replies yet. Be the first to help!
            </Text>
          </View>
        }
      />

      {isAuthenticated && (
        <View style={[styles.inputBar, { backgroundColor: theme.surface, borderTopColor: theme.border, paddingBottom: insets.bottom + webBottomInset + 8 }]}>
          <View style={styles.anonymousRow}>
            <View>
              <Text style={[styles.anonymousLabel, { color: theme.text }]}>Reply anonymously</Text>
              <Text style={[styles.anonymousDesc, { color: theme.textSecondary }]}>Your name won't be shown</Text>
            </View>
            <Switch
              value={replyAnonymous}
              onValueChange={setReplyAnonymous}
              trackColor={{ false: theme.border, true: Colors.primary + '60' }}
              thumbColor={replyAnonymous ? Colors.primary : '#f4f3f4'}
            />
          </View>
          <View style={styles.inputRow}>
            <TextInput
              ref={inputRef}
              style={[styles.replyInput, { color: theme.text, backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}
              placeholder={replyAnonymous ? "Reply anonymously..." : "Write a reply..."}
              placeholderTextColor={theme.textTertiary}
              value={replyText}
              onChangeText={setReplyText}
              multiline
              maxLength={2000}
            />
            <Pressable
              style={[styles.sendBtn, { backgroundColor: replyText.trim() ? Colors.primary : theme.surfaceSecondary }]}
              onPress={handleSendReply}
              disabled={!replyText.trim() || isSending}
            >
              {isSending ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Ionicons name="send" size={18} color={replyText.trim() ? '#FFF' : theme.textTertiary} />
              )}
            </Pressable>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  topBarTitle: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
  },
  loadingWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  questionSection: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  questionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  authorAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorAvatarLetter: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
  },
  questionAuthor: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  questionTime: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 1,
  },
  questionTitleFull: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    lineHeight: 24,
    marginBottom: 8,
  },
  questionDescFull: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    lineHeight: 22,
    marginBottom: 14,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  questionActions: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 16,
  },
  aiHelpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  aiHelpText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  aiAnswerCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
    gap: 8,
  },
  aiAnswerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aiAnswerLabel: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
  },
  aiAnswerContent: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    lineHeight: 21,
  },
  aiDisclaimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 4,
  },
  aiDisclaimerText: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    flex: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actionCount: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  followBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    marginLeft: 'auto' as any,
  },
  followBtnText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  repliesDivider: {
    borderTopWidth: 1,
    paddingTop: 16,
    marginBottom: 8,
  },
  repliesTitle: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
  },
  noReplies: {
    padding: 40,
    alignItems: 'center',
  },
  noRepliesText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  replyCard: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  bestAnswerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 10,
  },
  bestAnswerText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  replyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  replyAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replyAvatarLetter: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  replyAuthor: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  replyTime: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
  },
  replyActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bestAnswerBtn: {
    borderWidth: 1,
    borderRadius: 12,
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 8,
    alignSelf: 'flex-end',
  },
  reportText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  replyContent: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    lineHeight: 20,
    marginBottom: 8,
  },
  replyUpvoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  replyUpvoteCount: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  inputBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 6,
  },
  anonymousRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  anonymousLabel: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
  },
  anonymousDesc: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  replyInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    maxHeight: 100,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  authorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  repBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  repText: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
  },
  helpfulBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  helpfulText: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
  },
  questionDetailImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 14,
  },
});
