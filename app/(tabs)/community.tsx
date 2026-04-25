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
  Switch,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/store';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

const BLUE = '#1877F2';
const BG = '#F0F2F5';

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'legal', label: 'Legal' },
  { key: 'health', label: 'Health' },
  { key: 'finance', label: 'Finance' },
  { key: 'food_catering', label: 'Food' },
  { key: 'education', label: 'Education' },
  { key: 'housing', label: 'Housing' },
  { key: 'immigration', label: 'Immigration' },
  { key: 'business', label: 'Business' },
  { key: 'technology', label: 'Tech' },
  { key: 'other', label: 'Other' },
];

const SORT_OPTIONS = [
  { key: 'recent', label: 'Recent' },
  { key: 'popular', label: 'Most Upvoted' },
  { key: 'unanswered', label: 'Unanswered' },
];

const CAT_COLORS: Record<string, string> = {
  legal: '#7C3AED',
  health: '#059669',
  finance: '#D97706',
  food_catering: '#EA580C',
  education: '#2563EB',
  housing: '#0891B2',
  immigration: '#4F46E5',
  business: '#BE185D',
  technology: '#0F766E',
  other: '#6B7280',
};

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
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return `${Math.floor(days / 7)}w`;
}

function getCategoryLabel(key: string): string {
  return CATEGORIES.find(c => c.key === key)?.label || key;
}

export default function CommunityScreen() {
  const insets = useSafeAreaInsets();
  const webTop = Platform.OS === 'web' ? 67 : 0;
  const { isAuthenticated, currentUser } = useApp();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSort, setSelectedSort] = useState('recent');
  const [showAskModal, setShowAskModal] = useState(false);

  // Ask modal state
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

  const fetchQuestions = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const token = await getAuthToken();
      const url = new URL('/api/community/questions', getApiUrl());
      if (selectedCategory !== 'all') url.searchParams.set('category', selectedCategory);
      url.searchParams.set('sort', selectedSort);
      const res = await globalThis.fetch(url.toString(), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) setQuestions(await res.json());
    } catch {}
    finally { setLoading(false); setRefreshing(false); }
  }, [selectedCategory, selectedSort]);

  useEffect(() => { fetchQuestions(); }, [fetchQuestions]);

  useEffect(() => {
    if (isAuthenticated) {
      (async () => {
        try {
          const token = await getAuthToken();
          const res = await globalThis.fetch(new URL('/api/user/communities', getApiUrl()).toString(), {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) { const d = await res.json(); setUserCommunities(d.communities || []); }
        } catch {}
      })();
    }
  }, [isAuthenticated]);

  const handleUpvote = async (id: number) => {
    if (!isAuthenticated) { router.push('/auth/login'); return; }
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const token = await getAuthToken();
      const res = await globalThis.fetch(new URL(`/api/community/questions/${id}/upvote`, getApiUrl()).toString(), {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const { upvoted } = await res.json();
        setQuestions(prev => prev.map(q =>
          q.id === id ? { ...q, hasUpvoted: upvoted, upvoteCount: upvoted ? q.upvoteCount + 1 : q.upvoteCount - 1 } : q
        ));
      }
    } catch {}
  };

  const handleBookmark = async (id: number) => {
    if (!isAuthenticated) { router.push('/auth/login'); return; }
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const token = await getAuthToken();
      const res = await globalThis.fetch(new URL(`/api/community/questions/${id}/bookmark`, getApiUrl()).toString(), {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const { bookmarked } = await res.json();
        setQuestions(prev => prev.map(q => q.id === id ? { ...q, hasBookmarked: bookmarked } : q));
      }
    } catch {}
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.8 });
      if (!result.canceled && result.assets[0]) setAskImage(result.assets[0].uri);
    } catch {}
  };

  const uploadImage = async (uri: string): Promise<string | null> => {
    try {
      const token = await getAuthToken();
      const fd = new FormData();
      const fname = uri.split('/').pop() || 'photo.jpg';
      const ext = /\.(\w+)$/.exec(fname);
      fd.append('file', { uri, name: fname, type: ext ? `image/${ext[1]}` : 'image/jpeg' } as any);
      const res = await globalThis.fetch(new URL('/api/upload', getApiUrl()).toString(), {
        method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd,
      });
      if (res.ok) { const d = await res.json(); return d.url; }
    } catch {}
    return null;
  };

  const handleSubmitQuestion = async () => {
    if (!askTitle.trim() || !askDescription.trim()) return;
    setIsSubmitting(true);
    try {
      const token = await getAuthToken();
      let imageUrl: string | undefined;
      if (askImage) { const u = await uploadImage(askImage); if (u) imageUrl = u; }
      const res = await globalThis.fetch(new URL('/api/community/questions', getApiUrl()).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: askTitle.trim(), description: askDescription.trim(), communityId: askCommunityId || undefined, category: askCategory, isAnonymous: askAnonymous, imageUrl }),
      });
      if (res.ok) {
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setShowAskModal(false);
        setAskTitle(''); setAskDescription(''); setAskCategory('other');
        setAskCommunityId(''); setAskAnonymous(false); setAskImage(null); setAiAnswer('');
        fetchQuestions();
      }
    } catch {}
    finally { setIsSubmitting(false); }
  };

  const handleAskAI = async () => {
    if (!askTitle.trim() || !askDescription.trim()) return;
    setAiLoading(true); setAiAnswer('');
    try {
      const token = await getAuthToken();
      const res = await globalThis.fetch(new URL('/api/ai/community-answer', getApiUrl()).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: askTitle.trim(), description: askDescription.trim(), category: askCategory }),
      });
      if (res.ok) { const d = await res.json(); setAiAnswer(d.answer || ''); }
    } catch {}
    finally { setAiLoading(false); }
  };

  const catColor = (cat: string) => CAT_COLORS[cat] || '#6B7280';

  const renderQuestion = ({ item }: { item: Question }) => (
    <Pressable style={s.card} onPress={() => router.push(`/community/${item.id}`)}>
      {/* Card header */}
      <View style={s.cardHeader}>
        <View style={[s.authorAvatar, { backgroundColor: BLUE }]}>
          <Text style={s.authorAvatarText}>{(item.isAnonymous ? '?' : item.authorName[0] || '?').toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={s.authorName}>{item.isAnonymous ? 'Anonymous' : item.authorName}</Text>
            {item.authorReputation >= 10 && (
              <View style={[s.helpfulBadge, { backgroundColor: '#FEF3C7' }]}>
                <Text style={[s.helpfulText, { color: '#D97706' }]}>Helpful</Text>
              </View>
            )}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {item.communityName && (
              <Text style={s.metaText}>{item.communityName} ·</Text>
            )}
            <Text style={s.metaText}>{timeAgo(item.createdAt)}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {item.isSolved && (
            <Ionicons name="checkmark-circle" size={18} color="#22C55E" />
          )}
          <Pressable onPress={() => handleBookmark(item.id)}>
            <Ionicons name={item.hasBookmarked ? 'bookmark' : 'bookmark-outline'} size={20} color={item.hasBookmarked ? BLUE : '#9CA3AF'} />
          </Pressable>
        </View>
      </View>

      {/* Category pill */}
      <View style={[s.catPill, { backgroundColor: catColor(item.category) + '14' }]}>
        <View style={[s.catDot, { backgroundColor: catColor(item.category) }]} />
        <Text style={[s.catPillText, { color: catColor(item.category) }]}>{getCategoryLabel(item.category)}</Text>
      </View>

      {/* Title + Description */}
      <Text style={s.qTitle} numberOfLines={2}>{item.title}</Text>
      <Text style={s.qDesc} numberOfLines={2}>{item.description}</Text>

      {item.imageUrl && (
        <Image
          source={{ uri: item.imageUrl.startsWith('/') ? new URL(item.imageUrl, getApiUrl()).toString() : item.imageUrl }}
          style={s.qImage}
          contentFit="cover"
        />
      )}

      {/* Footer */}
      <View style={s.cardFooter}>
        <Pressable style={s.footerAction} onPress={() => handleUpvote(item.id)}>
          <Ionicons name={item.hasUpvoted ? 'arrow-up-circle' : 'arrow-up-circle-outline'} size={18} color={item.hasUpvoted ? BLUE : '#9CA3AF'} />
          <Text style={[s.footerCount, { color: item.hasUpvoted ? BLUE : '#9CA3AF' }]}>{item.upvoteCount}</Text>
        </Pressable>
        <Pressable style={s.footerAction} onPress={() => router.push(`/community/${item.id}`)}>
          <Ionicons name="chatbubble-outline" size={16} color="#9CA3AF" />
          <Text style={s.footerCount}>{item.replyCount} {item.replyCount === 1 ? 'reply' : 'replies'}</Text>
        </Pressable>
        <Pressable style={[s.answerBtn, { backgroundColor: BLUE + '12' }]} onPress={() => router.push(`/community/${item.id}`)}>
          <Text style={[s.answerBtnText, { color: BLUE }]}>Answer</Text>
        </Pressable>
      </View>
    </Pressable>
  );

  return (
    <View style={s.container}>
      {/* ── HEADER ── */}
      <View style={[s.header, { paddingTop: insets.top + webTop + 8 }]}>
        <View style={s.headerTop}>
          <Text style={s.title}>Community</Text>
          <Pressable
            style={[s.askBtn, { backgroundColor: BLUE }]}
            onPress={() => isAuthenticated ? setShowAskModal(true) : router.push('/auth/login')}
          >
            <Feather name="plus" size={14} color="#fff" />
            <Text style={s.askBtnText}>Ask</Text>
          </Pressable>
        </View>

        {/* Sort pills */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          {SORT_OPTIONS.map(opt => (
            <Pressable
              key={opt.key}
              style={[s.sortPill, { backgroundColor: selectedSort === opt.key ? BLUE : '#F3F4F6' }]}
              onPress={() => setSelectedSort(opt.key)}
            >
              <Text style={[s.sortPillText, { color: selectedSort === opt.key ? '#fff' : '#374151' }]}>{opt.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* ── CATEGORY FILTER ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={s.catScroll}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 10 }}
      >
        {CATEGORIES.map(c => (
          <Pressable
            key={c.key}
            style={[s.catFilterPill, {
              backgroundColor: selectedCategory === c.key ? BLUE : '#F3F4F6',
              borderColor: selectedCategory === c.key ? BLUE : 'transparent',
            }]}
            onPress={() => setSelectedCategory(c.key)}
          >
            <Text style={[s.catFilterText, { color: selectedCategory === c.key ? '#fff' : '#374151' }]}>{c.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* ── QUESTIONS LIST ── */}
      {loading ? (
        <View style={s.loadingWrap}>
          <ActivityIndicator color={BLUE} size="large" />
        </View>
      ) : (
        <FlatList
          data={questions}
          keyExtractor={q => q.id.toString()}
          renderItem={renderQuestion}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchQuestions(true); }}
              tintColor={BLUE}
            />
          }
          contentContainerStyle={{ gap: 8, paddingTop: 8, paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 0) + 90 }}
          ListEmptyComponent={
            <View style={s.emptyWrap}>
              <Ionicons name="chatbubbles-outline" size={48} color="#D1D5DB" />
              <Text style={s.emptyTitle}>No questions yet</Text>
              <Text style={s.emptySub}>Be the first to ask your community</Text>
              <Pressable style={[s.emptyBtn, { backgroundColor: BLUE }]} onPress={() => isAuthenticated ? setShowAskModal(true) : router.push('/auth/login')}>
                <Text style={s.emptyBtnText}>Ask a Question</Text>
              </Pressable>
            </View>
          }
        />
      )}

      {/* ── ASK MODAL ── */}
      <Modal visible={showAskModal} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setShowAskModal(false)}>
        <View style={s.modalWrap}>
          <View style={s.modalHeader}>
            <Pressable onPress={() => setShowAskModal(false)}>
              <Text style={[s.modalCancel, { color: '#6B7280' }]}>Cancel</Text>
            </Pressable>
            <Text style={s.modalTitle}>Ask the Community</Text>
            <Pressable
              style={[s.modalPost, { backgroundColor: !askTitle.trim() || !askDescription.trim() ? '#9CA3AF' : BLUE }]}
              onPress={handleSubmitQuestion}
              disabled={isSubmitting || !askTitle.trim() || !askDescription.trim()}
            >
              {isSubmitting ? <ActivityIndicator color="#fff" size="small" /> : <Text style={s.modalPostText}>Post</Text>}
            </Pressable>
          </View>

          <ScrollView style={s.modalScroll} keyboardShouldPersistTaps="handled">
            {/* Category selector */}
            <Pressable style={s.fieldRow} onPress={() => setShowCategoryPicker(true)}>
              <Text style={s.fieldLabel}>Category</Text>
              <View style={s.fieldValue}>
                <Text style={s.fieldValueText}>{getCategoryLabel(askCategory)}</Text>
                <Feather name="chevron-down" size={16} color="#9CA3AF" />
              </View>
            </Pressable>

            {/* Community selector */}
            {userCommunities.length > 0 && (
              <Pressable style={s.fieldRow} onPress={() => setShowCommunityPicker(true)}>
                <Text style={s.fieldLabel}>Community (optional)</Text>
                <View style={s.fieldValue}>
                  <Text style={s.fieldValueText}>
                    {askCommunityId ? userCommunities.find(c => c.id === askCommunityId)?.name || 'Select' : 'All communities'}
                  </Text>
                  <Feather name="chevron-down" size={16} color="#9CA3AF" />
                </View>
              </Pressable>
            )}

            <TextInput
              style={s.titleInput}
              placeholder="What's your question?"
              placeholderTextColor="#9CA3AF"
              value={askTitle}
              onChangeText={setAskTitle}
              maxLength={120}
              multiline
            />

            <TextInput
              style={s.descInput}
              placeholder="Give some details so the community can help you better…"
              placeholderTextColor="#9CA3AF"
              value={askDescription}
              onChangeText={setAskDescription}
              multiline
              maxLength={2000}
            />

            {askImage && (
              <View style={{ position: 'relative', marginHorizontal: 16 }}>
                <Image source={{ uri: askImage }} style={s.previewImg} contentFit="cover" />
                <Pressable style={s.removeImgBtn} onPress={() => setAskImage(null)}>
                  <Feather name="x" size={14} color="#fff" />
                </Pressable>
              </View>
            )}

            {/* AI Answer */}
            {(aiLoading || aiAnswer) && (
              <View style={[s.aiCard, { backgroundColor: BLUE + '08', borderColor: BLUE + '30' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Ionicons name="sparkles" size={16} color={BLUE} />
                  <Text style={[s.aiLabel, { color: BLUE }]}>AI Quick Answer</Text>
                </View>
                {aiLoading ? <ActivityIndicator color={BLUE} /> : <Text style={s.aiAnswer}>{aiAnswer}</Text>}
              </View>
            )}

            <View style={s.modalActions}>
              <Pressable style={s.modalActionBtn} onPress={pickImage}>
                <Feather name="image" size={18} color="#6B7280" />
                <Text style={s.modalActionText}>Photo</Text>
              </Pressable>
              <Pressable style={[s.modalActionBtn, { opacity: !askTitle.trim() || !askDescription.trim() ? 0.5 : 1 }]} onPress={handleAskAI} disabled={!askTitle.trim() || !askDescription.trim() || aiLoading}>
                <Ionicons name="sparkles" size={18} color={BLUE} />
                <Text style={[s.modalActionText, { color: BLUE }]}>Ask AI first</Text>
              </Pressable>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
                <Text style={s.fieldLabel}>Anonymous</Text>
                <Switch value={askAnonymous} onValueChange={setAskAnonymous} trackColor={{ true: BLUE }} thumbColor="#fff" />
              </View>
            </View>
          </ScrollView>

          {/* Category picker modal */}
          <Modal visible={showCategoryPicker} transparent animationType="fade" onRequestClose={() => setShowCategoryPicker(false)}>
            <Pressable style={s.pickerBackdrop} onPress={() => setShowCategoryPicker(false)}>
              <View style={s.pickerSheet}>
                <Text style={s.pickerTitle}>Select Category</Text>
                {CATEGORIES.filter(c => c.key !== 'all').map(c => (
                  <Pressable key={c.key} style={s.pickerItem} onPress={() => { setAskCategory(c.key); setShowCategoryPicker(false); }}>
                    <Text style={[s.pickerItemText, { color: askCategory === c.key ? BLUE : '#111827' }]}>{c.label}</Text>
                    {askCategory === c.key && <Ionicons name="checkmark" size={18} color={BLUE} />}
                  </Pressable>
                ))}
              </View>
            </Pressable>
          </Modal>

          {/* Community picker modal */}
          <Modal visible={showCommunityPicker} transparent animationType="fade" onRequestClose={() => setShowCommunityPicker(false)}>
            <Pressable style={s.pickerBackdrop} onPress={() => setShowCommunityPicker(false)}>
              <View style={s.pickerSheet}>
                <Text style={s.pickerTitle}>Select Community</Text>
                <Pressable style={s.pickerItem} onPress={() => { setAskCommunityId(''); setShowCommunityPicker(false); }}>
                  <Text style={[s.pickerItemText, { color: !askCommunityId ? BLUE : '#111827' }]}>All communities</Text>
                  {!askCommunityId && <Ionicons name="checkmark" size={18} color={BLUE} />}
                </Pressable>
                {userCommunities.map(c => (
                  <Pressable key={c.id} style={s.pickerItem} onPress={() => { setAskCommunityId(c.id); setShowCommunityPicker(false); }}>
                    <Text style={[s.pickerItemText, { color: askCommunityId === c.id ? BLUE : '#111827' }]}>{c.name}</Text>
                    {askCommunityId === c.id && <Ionicons name="checkmark" size={18} color={BLUE} />}
                  </Pressable>
                ))}
              </View>
            </Pressable>
          </Modal>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  header: {
    backgroundColor: '#fff', paddingHorizontal: 16, paddingBottom: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 3, zIndex: 10,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: 'Inter_700Bold', fontSize: 22, color: '#111827' },
  askBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20 },
  askBtnText: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 14 },
  sortPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20 },
  sortPillText: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  catScroll: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F3F4F6', maxHeight: 58, flexGrow: 0 },
  catFilterPill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 24, borderWidth: 1 },
  catFilterText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14, marginHorizontal: 0 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  authorAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  authorAvatarText: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 15 },
  authorName: { fontFamily: 'Inter_700Bold', fontSize: 14, color: '#111827' },
  helpfulBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 20 },
  helpfulText: { fontFamily: 'Inter_600SemiBold', fontSize: 10 },
  metaText: { fontFamily: 'Inter_400Regular', fontSize: 12, color: '#9CA3AF' },
  catPill: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, marginBottom: 8 },
  catDot: { width: 7, height: 7, borderRadius: 4 },
  catPillText: { fontFamily: 'Inter_700Bold', fontSize: 11 },
  qTitle: { fontFamily: 'Inter_700Bold', fontSize: 15, color: '#111827', lineHeight: 22, marginBottom: 4 },
  qDesc: { fontFamily: 'Inter_400Regular', fontSize: 13, color: '#6B7280', lineHeight: 20, marginBottom: 8 },
  qImage: { width: '100%', height: 160, borderRadius: 12, marginBottom: 10 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F9FAFB' },
  footerAction: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  footerCount: { fontFamily: 'Inter_500Medium', fontSize: 13, color: '#9CA3AF' },
  answerBtn: { marginLeft: 'auto', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 },
  answerBtnText: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  emptyWrap: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 32, gap: 10 },
  emptyTitle: { fontFamily: 'Inter_700Bold', fontSize: 18, color: '#374151' },
  emptySub: { fontFamily: 'Inter_400Regular', fontSize: 14, color: '#9CA3AF', textAlign: 'center' },
  emptyBtn: { paddingHorizontal: 28, paddingVertical: 14, borderRadius: 24, marginTop: 8 },
  emptyBtnText: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 15 },
  // Modal
  modalWrap: { flex: 1, backgroundColor: '#fff' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  modalCancel: { fontFamily: 'Inter_500Medium', fontSize: 15 },
  modalTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, color: '#111827' },
  modalPost: { paddingHorizontal: 18, paddingVertical: 9, borderRadius: 20 },
  modalPostText: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 14 },
  modalScroll: { flex: 1 },
  fieldRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  fieldLabel: { fontFamily: 'Inter_500Medium', fontSize: 14, color: '#374151' },
  fieldValue: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fieldValueText: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: BLUE },
  titleInput: { fontFamily: 'Inter_600SemiBold', fontSize: 18, color: '#111827', paddingHorizontal: 16, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F3F4F6', minHeight: 60 },
  descInput: { fontFamily: 'Inter_400Regular', fontSize: 15, color: '#111827', paddingHorizontal: 16, paddingVertical: 16, minHeight: 120, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  previewImg: { width: '100%', height: 180, borderRadius: 12, marginVertical: 8 },
  removeImgBtn: { position: 'absolute', top: 16, right: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  aiCard: { margin: 16, borderRadius: 16, padding: 16, borderWidth: 1 },
  aiLabel: { fontFamily: 'Inter_700Bold', fontSize: 14 },
  aiAnswer: { fontFamily: 'Inter_400Regular', fontSize: 14, color: '#374151', lineHeight: 22 },
  modalActions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#F3F4F6', gap: 12 },
  modalActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#E5E7EB' },
  modalActionText: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: '#6B7280' },
  pickerBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  pickerSheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 32 },
  pickerTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, color: '#111827', padding: 20, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  pickerItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F9FAFB' },
  pickerItemText: { fontFamily: 'Inter_500Medium', fontSize: 15 },
});
