import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  Modal,
  TextInput,
  ScrollView,
  ActivityIndicator,
  useColorScheme,
  Switch,
  Alert,
  Image,
} from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/store';
import { getApiUrl, getAuthToken, apiRequest } from '@/lib/query-client';

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'legal', label: 'Legal' },
  { key: 'health', label: 'Health' },
  { key: 'finance', label: 'Finance' },
  { key: 'food_catering', label: 'Food & Catering' },
  { key: 'education', label: 'Education' },
  { key: 'housing', label: 'Housing' },
  { key: 'immigration', label: 'Immigration' },
  { key: 'business', label: 'Business' },
  { key: 'technology', label: 'Technology' },
  { key: 'other', label: 'Other' },
];

const SORT_OPTIONS = [
  { key: 'recent', label: 'Recent' },
  { key: 'popular', label: 'Most Upvoted' },
  { key: 'unanswered', label: 'Unanswered' },
];

type Question = {
  id: number;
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

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  return `${weeks}w ago`;
}

function getCategoryLabel(key: string): string {
  return CATEGORIES.find(c => c.key === key)?.label || key;
}

export default function CommunityScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const theme = isDark ? Colors.dark : Colors.light;
  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const webBottomInset = Platform.OS === 'web' ? 34 : 0;

  const { isAuthenticated, currentUser } = useApp();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSort, setSelectedSort] = useState('recent');
  const [showAskModal, setShowAskModal] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);

  const [askTitle, setAskTitle] = useState('');
  const [askDescription, setAskDescription] = useState('');
  const [askCategory, setAskCategory] = useState('other');
  const [askCommunityId, setAskCommunityId] = useState('');
  const [askAnonymous, setAskAnonymous] = useState(false);
  const [askImage, setAskImage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userCommunities, setUserCommunities] = useState<Array<{ id: string; name: string }>>([]);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showCommunityPicker, setShowCommunityPicker] = useState(false);
  const [aiAnswer, setAiAnswer] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const fetchQuestions = useCallback(async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      const url = new URL('/api/community/questions', getApiUrl());
      if (selectedCategory !== 'all') url.searchParams.set('category', selectedCategory);
      url.searchParams.set('sort', selectedSort);
      const res = await globalThis.fetch(url.toString(), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        setQuestions(data);
      }
    } catch (err) {
      console.error('Fetch questions error:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedSort]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  useEffect(() => {
    if (isAuthenticated) {
      (async () => {
        try {
          const token = await getAuthToken();
          const res = await globalThis.fetch(new URL('/api/user/communities', getApiUrl()).toString(), {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            setUserCommunities(data.communities || []);
          }
        } catch {}
      })();
    }
  }, [isAuthenticated]);

  const handleUpvote = async (questionId: number) => {
    if (!isAuthenticated) return;
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const token = await getAuthToken();
      const res = await globalThis.fetch(new URL(`/api/community/questions/${questionId}/upvote`, getApiUrl()).toString(), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const { upvoted } = await res.json();
        setQuestions(prev => prev.map(q =>
          q.id === questionId ? { ...q, hasUpvoted: upvoted, upvoteCount: upvoted ? q.upvoteCount + 1 : q.upvoteCount - 1 } : q
        ));
      }
    } catch {}
  };

  const handleBookmark = async (questionId: number) => {
    if (!isAuthenticated) return;
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const token = await getAuthToken();
      const res = await globalThis.fetch(new URL(`/api/community/questions/${questionId}/bookmark`, getApiUrl()).toString(), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const { bookmarked } = await res.json();
        setQuestions(prev => prev.map(q =>
          q.id === questionId ? { ...q, hasBookmarked: bookmarked } : q
        ));
      }
    } catch {}
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        setAskImage(result.assets[0].uri);
      }
    } catch {}
  };

  const uploadImage = async (uri: string): Promise<string | null> => {
    try {
      const token = await getAuthToken();
      const formData = new FormData();
      const filename = uri.split('/').pop() || 'photo.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';
      formData.append('file', { uri, name: filename, type } as any);
      const res = await globalThis.fetch(new URL('/api/upload', getApiUrl()).toString(), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        return data.url;
      }
    } catch {}
    return null;
  };

  const handleSubmitQuestion = async () => {
    if (!askTitle.trim() || !askDescription.trim()) return;
    setIsSubmitting(true);
    try {
      const token = await getAuthToken();
      let imageUrl: string | undefined;
      if (askImage) {
        const uploaded = await uploadImage(askImage);
        if (uploaded) imageUrl = uploaded;
      }
      const res = await globalThis.fetch(new URL('/api/community/questions', getApiUrl()).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: askTitle.trim(),
          description: askDescription.trim(),
          communityId: askCommunityId || undefined,
          category: askCategory,
          isAnonymous: askAnonymous,
          imageUrl,
        }),
      });
      if (res.ok) {
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setShowAskModal(false);
        setAskTitle('');
        setAskDescription('');
        setAskCategory('other');
        setAskCommunityId('');
        setAskAnonymous(false);
        setAskImage(null);
        setAiAnswer('');
        fetchQuestions();
      }
    } catch {}
    finally { setIsSubmitting(false); }
  };

  const handleAskAI = async () => {
    if (!askTitle.trim() || !askDescription.trim()) return;
    setAiLoading(true);
    setAiAnswer('');
    try {
      const token = await getAuthToken();
      const res = await globalThis.fetch(new URL('/api/ai/community-answer', getApiUrl()).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: askTitle.trim(), description: askDescription.trim(), category: askCategory }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiAnswer(data.answer || '');
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch {}
    finally { setAiLoading(false); }
  };

  const renderQuestion = ({ item }: { item: Question }) => (
    <Pressable
      style={[styles.questionCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
      onPress={() => router.push(`/community/${item.id}`)}
    >
      <View style={styles.questionHeader}>
        <View style={[styles.avatarCircle, { backgroundColor: Colors.primary + '20' }]}>
          <Text style={[styles.avatarLetter, { color: Colors.primary }]}>
            {item.authorName[0]?.toUpperCase() || '?'}
          </Text>
        </View>
        <View style={styles.questionMeta}>
          <View style={styles.authorRow}>
            <Text style={[styles.authorName, { color: theme.text }]}>{item.authorName}</Text>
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
          <View style={styles.metaRow}>
            {item.communityName && (
              <View style={[styles.communityBadge, { backgroundColor: Colors.primary + '15' }]}>
                <Text style={[styles.communityBadgeText, { color: Colors.primary }]}>{item.communityName}</Text>
              </View>
            )}
            <View style={[styles.categoryBadge, { backgroundColor: theme.surfaceSecondary }]}>
              <Text style={[styles.categoryBadgeText, { color: theme.textSecondary }]}>{getCategoryLabel(item.category)}</Text>
            </View>
            {item.isSolved && (
              <View style={[styles.solvedBadge, { backgroundColor: Colors.success + '15' }]}>
                <Ionicons name="checkmark-circle" size={12} color={Colors.success} />
                <Text style={[styles.solvedText, { color: Colors.success }]}>Solved</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <Text style={[styles.questionTitle, { color: theme.text }]} numberOfLines={2}>{item.title}</Text>
      <Text style={[styles.questionDesc, { color: theme.textSecondary }]} numberOfLines={2}>{item.description}</Text>

      {item.imageUrl && (
        <Image
          source={{ uri: item.imageUrl.startsWith('/') ? new URL(item.imageUrl, getApiUrl()).toString() : item.imageUrl }}
          style={styles.questionImage}
          resizeMode="cover"
        />
      )}

      <View style={styles.questionFooter}>
        <View style={styles.footerLeft}>
          <Pressable style={styles.footerAction} onPress={() => handleUpvote(item.id)}>
            <Ionicons name={item.hasUpvoted ? 'arrow-up-circle' : 'arrow-up-circle-outline'} size={18} color={item.hasUpvoted ? Colors.primary : theme.textTertiary} />
            <Text style={[styles.footerCount, { color: item.hasUpvoted ? Colors.primary : theme.textTertiary }]}>{item.upvoteCount}</Text>
          </Pressable>
          <View style={styles.footerAction}>
            <Ionicons name="chatbubble-outline" size={16} color={theme.textTertiary} />
            <Text style={[styles.footerCount, { color: theme.textTertiary }]}>{item.replyCount} replies</Text>
          </View>
        </View>
        <View style={styles.footerRight}>
          <Pressable onPress={() => handleBookmark(item.id)}>
            <Ionicons name={item.hasBookmarked ? 'bookmark' : 'bookmark-outline'} size={18} color={item.hasBookmarked ? Colors.primary : theme.textTertiary} />
          </Pressable>
          <Text style={[styles.timeAgo, { color: theme.textTertiary }]}>{timeAgo(item.createdAt)}</Text>
        </View>
      </View>
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <View style={styles.headerTop}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Feather name="arrow-left" size={24} color={theme.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Community</Text>
          {isAuthenticated && (
            <Pressable
              style={[styles.askButton, { backgroundColor: Colors.primary }]}
              onPress={() => setShowAskModal(true)}
            >
              <Ionicons name="add" size={18} color="#FFF" />
              <Text style={styles.askButtonText}>Ask</Text>
            </Pressable>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {CATEGORIES.map(cat => (
            <Pressable
              key={cat.key}
              style={[
                styles.chip,
                selectedCategory === cat.key
                  ? { backgroundColor: Colors.primary }
                  : { backgroundColor: theme.surfaceSecondary, borderColor: theme.border, borderWidth: 1 },
              ]}
              onPress={() => setSelectedCategory(cat.key)}
            >
              <Text style={[
                styles.chipText,
                { color: selectedCategory === cat.key ? '#FFF' : theme.textSecondary },
              ]}>{cat.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.sortRow}>
          {SORT_OPTIONS.map(opt => (
            <Pressable
              key={opt.key}
              style={[styles.sortOption, selectedSort === opt.key && styles.sortOptionActive]}
              onPress={() => setSelectedSort(opt.key)}
            >
              <Text style={[
                styles.sortOptionText,
                { color: selectedSort === opt.key ? Colors.primary : theme.textTertiary },
              ]}>{opt.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : questions.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="chatbubbles-outline" size={48} color={theme.textTertiary} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>No questions yet</Text>
          <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            Be the first to ask your community for help!
          </Text>
          {isAuthenticated && (
            <Pressable
              style={[styles.emptyAskButton, { backgroundColor: Colors.primary }]}
              onPress={() => setShowAskModal(true)}
            >
              <Text style={styles.emptyAskButtonText}>Ask a Question</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <FlatList
          data={questions}
          keyExtractor={item => item.id.toString()}
          renderItem={renderQuestion}
          contentContainerStyle={{ paddingBottom: insets.bottom + webBottomInset + 90, paddingTop: 8 }}
          showsVerticalScrollIndicator={false}
          onRefresh={fetchQuestions}
          refreshing={loading}
        />
      )}

      <Modal visible={showAskModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Ask the Community</Text>
              <Pressable onPress={() => { setShowAskModal(false); setAiAnswer(''); }}>
                <Ionicons name="close" size={24} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <TextInput
                style={[styles.modalInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSecondary }]}
                placeholder="Your question title..."
                placeholderTextColor={theme.textTertiary}
                value={askTitle}
                onChangeText={(t) => { setAskTitle(t); setAiAnswer(''); }}
              />

              <TextInput
                style={[styles.modalTextArea, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceSecondary }]}
                placeholder="Describe your question or situation..."
                placeholderTextColor={theme.textTertiary}
                value={askDescription}
                onChangeText={(t) => { setAskDescription(t); setAiAnswer(''); }}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />

              {askTitle.trim().length > 5 && askDescription.trim().length > 10 && !aiAnswer && (
                <Pressable
                  style={[styles.aiSuggestBtn, { backgroundColor: Colors.primary + '10', borderColor: Colors.primary + '30' }]}
                  onPress={handleAskAI}
                  disabled={aiLoading}
                >
                  {aiLoading ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  ) : (
                    <Ionicons name="sparkles" size={16} color={Colors.primary} />
                  )}
                  <Text style={[styles.aiSuggestText, { color: Colors.primary }]}>
                    {aiLoading ? 'Getting AI answer...' : 'Get instant AI answer first'}
                  </Text>
                </Pressable>
              )}

              {!!aiAnswer && (
                <View style={[styles.aiAnswerBox, { backgroundColor: Colors.primary + '08', borderColor: Colors.primary + '25' }]}>
                  <View style={styles.aiAnswerHeader}>
                    <Ionicons name="sparkles" size={14} color={Colors.primary} />
                    <Text style={[styles.aiAnswerLabel, { color: Colors.primary }]}>AI Answer</Text>
                  </View>
                  <Text style={[styles.aiAnswerText, { color: theme.text }]}>{aiAnswer}</Text>
                  <Text style={[styles.aiAnswerHint, { color: theme.textTertiary }]}>
                    Still need community input? Post your question below.
                  </Text>
                </View>
              )}

              <Pressable
                style={[styles.pickerButton, { borderColor: theme.border, backgroundColor: theme.surfaceSecondary }]}
                onPress={() => setShowCommunityPicker(!showCommunityPicker)}
              >
                <Text style={[styles.pickerText, { color: askCommunityId ? theme.text : theme.textTertiary }]}>
                  {askCommunityId ? userCommunities.find(c => c.id === askCommunityId)?.name : 'Select your community'}
                </Text>
                <Feather name="chevron-down" size={18} color={theme.textTertiary} />
              </Pressable>
              {showCommunityPicker && (
                <View style={[styles.pickerDropdown, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <Pressable
                    style={[styles.pickerOption, !askCommunityId && { backgroundColor: Colors.primary + '10' }]}
                    onPress={() => { setAskCommunityId(''); setShowCommunityPicker(false); setAiAnswer(''); }}
                  >
                    <Text style={[styles.pickerOptionText, { color: theme.textSecondary }]}>No specific community</Text>
                  </Pressable>
                  {userCommunities.map(c => (
                    <Pressable
                      key={c.id}
                      style={[styles.pickerOption, askCommunityId === c.id && { backgroundColor: Colors.primary + '10' }]}
                      onPress={() => { setAskCommunityId(c.id); setShowCommunityPicker(false); setAiAnswer(''); }}
                    >
                      <Text style={[styles.pickerOptionText, { color: theme.text }]}>{c.name}</Text>
                    </Pressable>
                  ))}
                </View>
              )}

              <Pressable
                style={[styles.pickerButton, { borderColor: theme.border, backgroundColor: theme.surfaceSecondary }]}
                onPress={() => setShowCategoryPicker(!showCategoryPicker)}
              >
                <Text style={[styles.pickerText, { color: askCategory !== 'other' ? theme.text : theme.textTertiary }]}>
                  {askCategory !== 'other' ? getCategoryLabel(askCategory) : 'Select a category'}
                </Text>
                <Feather name="chevron-down" size={18} color={theme.textTertiary} />
              </Pressable>
              {showCategoryPicker && (
                <View style={[styles.pickerDropdown, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  {CATEGORIES.filter(c => c.key !== 'all').map(cat => (
                    <Pressable
                      key={cat.key}
                      style={[styles.pickerOption, askCategory === cat.key && { backgroundColor: Colors.primary + '10' }]}
                      onPress={() => { setAskCategory(cat.key); setShowCategoryPicker(false); setAiAnswer(''); }}
                    >
                      <Text style={[styles.pickerOptionText, { color: theme.text }]}>{cat.label}</Text>
                    </Pressable>
                  ))}
                </View>
              )}

              <Pressable
                style={[styles.imagePickerBtn, { borderColor: theme.border, backgroundColor: theme.surfaceSecondary }]}
                onPress={pickImage}
              >
                <Ionicons name="image-outline" size={20} color={theme.textSecondary} />
                <Text style={[styles.imagePickerText, { color: theme.textSecondary }]}>
                  {askImage ? 'Change image' : 'Attach an image'}
                </Text>
              </Pressable>
              {askImage && (
                <View style={styles.imagePreviewWrap}>
                  <Image source={{ uri: askImage }} style={styles.imagePreview} resizeMode="cover" />
                  <Pressable style={styles.imageRemoveBtn} onPress={() => setAskImage(null)}>
                    <Ionicons name="close-circle" size={22} color={Colors.error} />
                  </Pressable>
                </View>
              )}

              <View style={styles.anonymousRow}>
                <View>
                  <Text style={[styles.anonymousLabel, { color: theme.text }]}>Post anonymously</Text>
                  <Text style={[styles.anonymousDesc, { color: theme.textSecondary }]}>Your name won't be shown</Text>
                </View>
                <Switch
                  value={askAnonymous}
                  onValueChange={setAskAnonymous}
                  trackColor={{ false: theme.border, true: Colors.primary + '60' }}
                  thumbColor={askAnonymous ? Colors.primary : '#f4f3f4'}
                />
              </View>

              <Pressable
                style={[
                  styles.postButton,
                  { backgroundColor: Colors.primary },
                  (!askTitle.trim() || !askDescription.trim() || isSubmitting) && { opacity: 0.5 },
                ]}
                onPress={handleSubmitQuestion}
                disabled={!askTitle.trim() || !askDescription.trim() || isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text style={styles.postButtonText}>Post Question</Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    borderBottomWidth: 1,
    paddingBottom: 8,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backButton: { padding: 4 },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
  },
  askButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  askButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  chipRow: {
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 10,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  chipText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  sortRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 16,
  },
  sortOption: {
    paddingVertical: 4,
  },
  sortOptionActive: {
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary,
  },
  sortOptionText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
  },
  emptyAskButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  emptyAskButtonText: {
    color: '#FFF',
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  questionCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
  },
  questionHeader: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  questionMeta: {
    flex: 1,
    gap: 4,
  },
  authorName: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  communityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  communityBadgeText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  solvedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  solvedText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  questionTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    lineHeight: 20,
    marginBottom: 4,
  },
  questionDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 18,
    marginBottom: 12,
  },
  questionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerLeft: {
    flexDirection: 'row',
    gap: 16,
  },
  footerAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerCount: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timeAgo: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: Platform.OS === 'web' ? 34 : 40,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    marginBottom: 12,
  },
  modalTextArea: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    marginBottom: 12,
    minHeight: 100,
  },
  pickerButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
  },
  pickerText: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
  pickerDropdown: {
    borderWidth: 1,
    borderRadius: 12,
    marginTop: -8,
    marginBottom: 12,
    overflow: 'hidden',
  },
  pickerOption: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pickerOptionText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  anonymousRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 4,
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
  postButton: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  postButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  aiSuggestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  aiSuggestText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  aiAnswerBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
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
  aiAnswerText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    lineHeight: 21,
  },
  aiAnswerHint: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    fontStyle: 'italic',
    marginTop: 2,
  },
  authorRow: {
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
  questionImage: {
    width: '100%',
    height: 160,
    borderRadius: 10,
    marginBottom: 12,
  },
  imagePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
  },
  imagePickerText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  imagePreviewWrap: {
    marginBottom: 12,
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: 140,
    borderRadius: 10,
  },
  imageRemoveBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
});
