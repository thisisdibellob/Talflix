import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../../constants/theme';
import { contents } from '../../data/contents.generated';
import { ContentCard } from '../../components/ContentCard';
import { genreNames, searchByTitle, searchCreators } from '../../utils/catalog';
import type { Content } from '../../types/content';

type Filters = {
  quality?: number;
  difficulty?: number;
  playTime?: number;
  origin?: number;
  genre?: number;
};

function ChipGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value?: number;
  onChange: (value?: number) => void;
}) {
  return (
    <View style={styles.filterRow}>
      <Text style={styles.filterLabel}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {options.map((option, index) => {
          const optionValue = index + 1;
          const selected = value === optionValue;
          return (
            <Pressable
              key={option}
              onPress={() => onChange(selected ? undefined : optionValue)}
              style={[styles.chip, selected && styles.selectedChip]}
            >
              <Text style={styles.chipText}>{option}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function SearchScreen() {
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();
  const columns = width >= 700 ? 4 : 2;
  const cardWidth = (width - 40 - (columns - 1) * 10) / columns;
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'content' | 'creator'>('content');
  const [filters, setFilters] = useState<Filters>({});
  const hasFilter = Object.values(filters).some(Boolean);

  const filtered = useMemo(() => {
    if (!hasFilter) {
      return query ? searchByTitle(query) : [];
    }
    return contents.filter(
      item =>
        (!filters.quality || item.quality === filters.quality) &&
        (!filters.difficulty || item.difficulty === filters.difficulty) &&
        (!filters.playTime || item.playTime === filters.playTime) &&
        (!filters.origin || item.origin === filters.origin) &&
        (!filters.genre ||
          item.genres[filters.genre - 1] === '1' ||
          item.genres[filters.genre - 1] === '2'),
    );
  }, [filters, hasFilter, query]);
  const creators = useMemo(() => (query ? searchCreators(query) : []), [query]);
  const update = (key: keyof Filters, value?: number) => {
    Keyboard.dismiss();
    setQuery('');
    setFilters(previous => ({ ...previous, [key]: value }));
  };
  const open = (content: Content) =>
    navigation.navigate('Detail', { code: content.code });

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={tab === 'content' ? filtered : []}
      keyExtractor={item => item.code}
      key={columns}
      numColumns={columns}
      columnWrapperStyle={styles.gridRow}
      renderItem={({ item }) => (
        <ContentCard content={item} onPress={open} width={cardWidth} />
      )}
      ListHeaderComponent={
        <>
          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput
              value={query}
              onChangeText={text => {
                setQuery(text);
                setFilters({});
              }}
              placeholder="제목 또는 제작자를 검색하세요"
              placeholderTextColor={colors.muted}
              style={styles.input}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')}>
                <Text style={styles.clear}>×</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.tabs}>
            <Pressable
              onPress={() => setTab('content')}
              style={[styles.tab, tab === 'content' && styles.activeTab]}
            >
              <Text style={styles.tabText}>콘텐츠</Text>
            </Pressable>
            <Pressable
              onPress={() => setTab('creator')}
              style={[styles.tab, tab === 'creator' && styles.activeTab]}
            >
              <Text style={styles.tabText}>제작자</Text>
            </Pressable>
          </View>
          {tab === 'content' && (
            <View style={styles.filters}>
              <ChipGroup
                label="퀄리티"
                options={[
                  'Basic',
                  'Standard',
                  'Good',
                  'Excellent',
                  'Masterpiece',
                ]}
                value={filters.quality}
                onChange={value => update('quality', value)}
              />
              <ChipGroup
                label="난이도"
                options={['쉬움', '보통', '어려움']}
                value={filters.difficulty}
                onChange={value => update('difficulty', value)}
              />
              <ChipGroup
                label="플레이타임"
                options={[
                  '5분 이하',
                  '10분',
                  '15분',
                  '20분',
                  '30분',
                  '40분',
                  '1시간',
                  '1시간 30분',
                  '2시간',
                  '3시간 이상',
                ]}
                value={filters.playTime}
                onChange={value => update('playTime', value)}
              />
              <ChipGroup
                label="원산지"
                options={['한국', '해외']}
                value={filters.origin}
                onChange={value => update('origin', value)}
              />
              <ChipGroup
                label="장르"
                options={genreNames}
                value={filters.genre}
                onChange={value => update('genre', value)}
              />
              {(hasFilter || query) && (
                <Text style={styles.resultCount}>
                  {filtered.length}개의 결과
                </Text>
              )}
            </View>
          )}
          {tab === 'creator' && (
            <View style={styles.creatorList}>
              {creators.map(creator => (
                <Pressable
                  key={creator}
                  style={styles.creator}
                  onPress={() => navigation.navigate('MyList', { creator })}
                >
                  <View style={styles.avatar} />
                  <Text style={styles.creatorText}>{creator}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </>
      }
      ListEmptyComponent={
        tab === 'content' && (hasFilter || query) ? (
          <Text style={styles.empty}>검색 결과가 없습니다.</Text>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40 },
  searchBox: {
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginTop: 8,
  },
  searchIcon: { fontSize: 24, color: colors.muted, marginRight: 8 },
  input: { flex: 1, color: colors.text, fontSize: 15 },
  clear: { color: colors.text, fontSize: 27, paddingHorizontal: 6 },
  tabs: { flexDirection: 'row', marginTop: 16, marginBottom: 14 },
  tab: {
    flex: 1,
    paddingVertical: 11,
    borderBottomWidth: 2,
    borderBottomColor: colors.surface,
    alignItems: 'center',
  },
  activeTab: { borderBottomColor: colors.point },
  tabText: { color: colors.text, fontWeight: '700' },
  filters: { marginBottom: 8 },
  filterRow: { marginBottom: 13 },
  filterLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 7,
  },
  chips: { gap: 8 },
  chip: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  selectedChip: { backgroundColor: colors.point },
  chipText: { color: colors.text, fontSize: 12, fontWeight: '600' },
  resultCount: { color: colors.secondaryText, marginVertical: 8 },
  gridRow: { justifyContent: 'space-between' },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 50 },
  creatorList: { gap: 12 },
  creator: { alignItems: 'center', padding: 10 },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: colors.surface,
  },
  creatorText: { color: colors.secondaryText, marginTop: 8 },
});
