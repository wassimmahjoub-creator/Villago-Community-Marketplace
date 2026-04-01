import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { COMMUNITY_GROUPS, VISIBILITY_OPTIONS, type CommunityVisibility } from '@/lib/data';

interface CommunityItem {
  id: string;
  name: string;
  type: string;
  color: string;
  icon: string;
  parentId?: string | null;
}

interface CommunitySelectorProps {
  communities: CommunityItem[];
  isLoading: boolean;
  selectedIds: string[];
  visibilityMap: Record<string, CommunityVisibility>;
  primaryId: string | null;
  onToggle: (id: string) => void;
  onSetPrimary: (id: string) => void;
  onSetVisibility: (id: string, visibility: CommunityVisibility) => void;
  onClearAll: () => void;
  maxSelections?: number;
  showPrivacyControls?: boolean;
}

export default function CommunitySelector({
  communities,
  isLoading,
  selectedIds,
  visibilityMap,
  primaryId,
  onToggle,
  onSetPrimary,
  onSetVisibility,
  onClearAll,
  maxSelections = 50,
  showPrivacyControls = true,
}: CommunitySelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const [visibilityMenuId, setVisibilityMenuId] = useState<string | null>(null);

  const toggleGroup = useCallback((type: string) => {
    setExpandedGroups(prev =>
      prev.includes(type) ? prev.filter(g => g !== type) : [...prev, type]
    );
  }, []);

  const filteredCommunities = useMemo(() => {
    if (!searchQuery.trim()) return communities;
    const q = searchQuery.toLowerCase();
    return communities.filter(c => c.name.toLowerCase().includes(q));
  }, [communities, searchQuery]);

  const suggestedCommunities = useMemo(() => {
    if (selectedIds.length === 0) return [];
    const selectedTypes = new Set(
      communities.filter(c => selectedIds.includes(c.id)).map(c => c.type)
    );
    const selectedParents = new Set(
      communities.filter(c => selectedIds.includes(c.id) && c.parentId).map(c => c.parentId)
    );
    return communities.filter(c =>
      !selectedIds.includes(c.id) &&
      (selectedTypes.has(c.type) || selectedParents.has(c.id) ||
        (c.parentId && selectedIds.includes(c.parentId)))
    ).slice(0, 8);
  }, [communities, selectedIds]);

  const isSearching = searchQuery.trim().length > 0;

  if (isLoading) {
    return <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 16 }} />;
  }

  return (
    <View>
      <View style={s.searchContainer}>
        <Feather name="search" size={16} color="#9CA3AF" />
        <TextInput
          style={s.searchInput}
          placeholder="Search communities..."
          placeholderTextColor="#9CA3AF"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery('')}>
            <Feather name="x" size={16} color="#9CA3AF" />
          </Pressable>
        )}
      </View>

      {selectedIds.length > 0 && (
        <View style={s.selectedHeader}>
          <Text style={s.selectedCount}>{selectedIds.length} selected</Text>
          <Pressable onPress={onClearAll}>
            <Text style={s.clearText}>Clear all</Text>
          </Pressable>
        </View>
      )}

      {suggestedCommunities.length > 0 && !isSearching && (
        <View style={s.suggestedSection}>
          <Text style={s.suggestedLabel}>Suggested for you</Text>
          <View style={s.chipRow}>
            {suggestedCommunities.map(c => (
              <Pressable
                key={c.id}
                style={[s.chip, { borderColor: '#E5E7EB', backgroundColor: '#F9FAFB' }]}
                onPress={() => {
                  if (Platform.OS !== 'web') Haptics.selectionAsync();
                  onToggle(c.id);
                }}
              >
                <Feather name="plus" size={12} color="#6B7280" />
                <Text style={[s.chipText, { color: '#6B7280' }]}>{c.name}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {isSearching ? (
        <View style={s.searchResults}>
          {filteredCommunities.length === 0 ? (
            <Text style={s.noResults}>No communities found</Text>
          ) : (
            <View style={s.chipRow}>
              {filteredCommunities.map(c => {
                const isSelected = selectedIds.includes(c.id);
                const group = COMMUNITY_GROUPS.find(g => g.type === c.type);
                const color = group?.color || '#6B7280';
                return (
                  <Pressable
                    key={c.id}
                    style={[s.chip, {
                      borderColor: isSelected ? color + '40' : '#E5E7EB',
                      backgroundColor: isSelected ? color + '12' : '#FFFFFF',
                    }]}
                    onPress={() => {
                      if (Platform.OS !== 'web') Haptics.selectionAsync();
                      onToggle(c.id);
                    }}
                  >
                    <Text style={[s.chipText, {
                      color: isSelected ? color : '#6B7280',
                      fontFamily: isSelected ? 'Inter_600SemiBold' : 'Inter_400Regular',
                    }]}>{c.name}</Text>
                    {isSelected && <Feather name="check" size={12} color={color} />}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      ) : (
        COMMUNITY_GROUPS.map(group => {
          const groupCommunities = filteredCommunities.filter(c => c.type === group.type);
          if (groupCommunities.length === 0) return null;
          const isExpanded = expandedGroups.includes(group.type);
          const selectedInGroup = groupCommunities.filter(c => selectedIds.includes(c.id)).length;

          const parents = groupCommunities.filter(c => !c.parentId);
          const children = groupCommunities.filter(c => !!c.parentId);
          const childMap: Record<string, CommunityItem[]> = {};
          children.forEach(c => {
            if (c.parentId) {
              if (!childMap[c.parentId]) childMap[c.parentId] = [];
              childMap[c.parentId].push(c);
            }
          });

          return (
            <View key={group.type} style={s.groupContainer}>
              <Pressable
                style={s.groupHeader}
                onPress={() => toggleGroup(group.type)}
              >
                <View style={[s.groupDot, { backgroundColor: group.color }]} />
                <Text style={s.groupLabel}>{group.label}</Text>
                {selectedInGroup > 0 && (
                  <View style={[s.countBadge, { backgroundColor: group.color + '18' }]}>
                    <Text style={[s.countText, { color: group.color }]}>{selectedInGroup}</Text>
                  </View>
                )}
                <Feather name={isExpanded ? 'chevron-up' : 'chevron-down'} size={16} color="#9CA3AF" />
              </Pressable>
              {isExpanded && (
                <View style={s.groupContent}>
                  {parents.map(parent => {
                    const isSelected = selectedIds.includes(parent.id);
                    const subs = childMap[parent.id] || [];
                    return (
                      <View key={parent.id}>
                        <View style={s.parentRow}>
                          <Pressable
                            style={[s.chip, {
                              borderColor: isSelected ? group.color + '40' : '#E5E7EB',
                              backgroundColor: isSelected ? group.color + '12' : '#FFFFFF',
                            }]}
                            onPress={() => {
                              if (Platform.OS !== 'web') Haptics.selectionAsync();
                              onToggle(parent.id);
                            }}
                          >
                            <Text style={[s.chipText, {
                              color: isSelected ? group.color : '#6B7280',
                              fontFamily: isSelected ? 'Inter_600SemiBold' : 'Inter_400Regular',
                            }]}>{parent.name}</Text>
                            {isSelected && showPrivacyControls && (
                              <Pressable
                                onPress={(e) => {
                                  e.stopPropagation?.();
                                  setVisibilityMenuId(visibilityMenuId === parent.id ? null : parent.id);
                                }}
                                hitSlop={8}
                              >
                                <Feather
                                  name={VISIBILITY_OPTIONS.find(v => v.value === (visibilityMap[parent.id] || 'visible'))?.icon as any || 'eye'}
                                  size={12}
                                  color={group.color}
                                />
                              </Pressable>
                            )}
                            {isSelected && !showPrivacyControls && (
                              <Feather name="check" size={12} color={group.color} />
                            )}
                          </Pressable>
                          {visibilityMenuId === parent.id && (
                            <View style={s.visibilityMenu}>
                              {VISIBILITY_OPTIONS.map(opt => (
                                <Pressable
                                  key={opt.value}
                                  style={[s.visibilityOption, (visibilityMap[parent.id] || 'visible') === opt.value && s.visibilityOptionActive]}
                                  onPress={() => {
                                    onSetVisibility(parent.id, opt.value);
                                    setVisibilityMenuId(null);
                                  }}
                                >
                                  <Feather name={opt.icon as any} size={14} color={(visibilityMap[parent.id] || 'visible') === opt.value ? Colors.primary : '#6B7280'} />
                                  <View style={{ flex: 1 }}>
                                    <Text style={s.visibilityLabel}>{opt.label}</Text>
                                    <Text style={s.visibilityDesc}>{opt.description}</Text>
                                  </View>
                                </Pressable>
                              ))}
                            </View>
                          )}
                        </View>
                        {subs.length > 0 && (
                          <View style={s.subRow}>
                            {subs.map(sub => {
                              const subSelected = selectedIds.includes(sub.id);
                              return (
                                <View key={sub.id}>
                                  <Pressable
                                    style={[s.chip, s.subChip, {
                                      borderColor: subSelected ? group.color + '40' : '#E5E7EB',
                                      backgroundColor: subSelected ? group.color + '12' : '#FFFFFF',
                                    }]}
                                    onPress={() => {
                                      if (Platform.OS !== 'web') Haptics.selectionAsync();
                                      onToggle(sub.id);
                                    }}
                                  >
                                    <Text style={[s.chipText, s.subChipText, {
                                      color: subSelected ? group.color : '#9CA3AF',
                                      fontFamily: subSelected ? 'Inter_600SemiBold' : 'Inter_400Regular',
                                    }]}>{sub.name}</Text>
                                    {subSelected && showPrivacyControls && (
                                      <Pressable
                                        onPress={(e) => {
                                          e.stopPropagation?.();
                                          setVisibilityMenuId(visibilityMenuId === sub.id ? null : sub.id);
                                        }}
                                        hitSlop={8}
                                      >
                                        <Feather
                                          name={VISIBILITY_OPTIONS.find(v => v.value === (visibilityMap[sub.id] || 'visible'))?.icon as any || 'eye'}
                                          size={11}
                                          color={group.color}
                                        />
                                      </Pressable>
                                    )}
                                    {subSelected && !showPrivacyControls && (
                                      <Feather name="check" size={11} color={group.color} />
                                    )}
                                  </Pressable>
                                  {visibilityMenuId === sub.id && (
                                    <View style={s.visibilityMenu}>
                                      {VISIBILITY_OPTIONS.map(opt => (
                                        <Pressable
                                          key={opt.value}
                                          style={[s.visibilityOption, (visibilityMap[sub.id] || 'visible') === opt.value && s.visibilityOptionActive]}
                                          onPress={() => {
                                            onSetVisibility(sub.id, opt.value);
                                            setVisibilityMenuId(null);
                                          }}
                                        >
                                          <Feather name={opt.icon as any} size={14} color={(visibilityMap[sub.id] || 'visible') === opt.value ? Colors.primary : '#6B7280'} />
                                          <View style={{ flex: 1 }}>
                                            <Text style={s.visibilityLabel}>{opt.label}</Text>
                                            <Text style={s.visibilityDesc}>{opt.description}</Text>
                                          </View>
                                        </Pressable>
                                      ))}
                                    </View>
                                  )}
                                </View>
                              );
                            })}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })
      )}
    </View>
  );
}

const s = StyleSheet.create({
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#374151',
    outlineStyle: 'none' as any,
  },
  selectedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  selectedCount: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: '#6B7280',
  },
  clearText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  suggestedSection: {
    marginBottom: 12,
  },
  suggestedLabel: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: '#9CA3AF',
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  subChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  subChipText: {
    fontSize: 12,
  },
  searchResults: {
    paddingTop: 4,
  },
  noResults: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
    textAlign: 'center',
    paddingVertical: 20,
  },
  groupContainer: {
    marginBottom: 4,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 8,
  },
  groupDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  groupLabel: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#374151',
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  groupContent: {
    paddingBottom: 8,
  },
  parentRow: {
    marginBottom: 4,
  },
  subRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingLeft: 16,
    paddingBottom: 8,
  },
  visibilityMenu: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 4,
    marginTop: 4,
    marginBottom: 8,
    ...Platform.select({
      web: { boxShadow: '0 4px 12px rgba(0,0,0,0.1)' },
      default: { elevation: 4 },
    }),
  },
  visibilityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  visibilityOptionActive: {
    backgroundColor: Colors.primary + '0A',
  },
  visibilityLabel: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: '#374151',
  },
  visibilityDesc: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: '#9CA3AF',
  },
});
