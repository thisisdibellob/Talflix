import React, { useMemo, useRef, useState } from 'react';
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
import { LegacyIcon } from '../../components/LegacyIcon';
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
      <Text
        style={[
          styles.filterLabel,
          label === '플레이타임' && styles.longFilterLabel,
        ]}
      >
        {label}   :
      </Text>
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
  const listRef = useRef<FlatList<Content>>(null);
  const { width } = useWindowDimensions();
  const columns = width >= 700 ? 4 : 2;
  const cardWidth = (width - 40 - (columns - 1) * 10) / columns;
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'content' | 'creator'>('content');
  const [filters, setFilters] = useState<Filters>({});
  const [showScrollTop, setShowScrollTop] = useState(false);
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
    setTab('content');
    setQuery('');
    setFilters(previous => ({ ...previous, [key]: value }));
  };
  const open = (content: Content) =>
    navigation.navigate('Detail', { code: content.code });

  return (
    <View style={styles.screen}>
      <FlatList
        ref={listRef}
        contentContainerStyle={styles.content}
        data={tab === 'content' ? filtered : []}
        keyExtractor={item => item.code}
        key={columns}
        numColumns={columns}
        columnWrapperStyle={styles.gridRow}
        onScroll={({ nativeEvent }) =>
          setShowScrollTop(nativeEvent.contentOffset.y > 500)
        }
        scrollEventThrottle={100}
        renderItem={({ item }) => (
          <ContentCard content={item} onPress={open} width={cardWidth} />
        )}
        ListHeaderComponent={
          <>
          <View style={styles.searchBox}>
            <LegacyIcon name="search" size={30} color={colors.background} />
            <TextInput
              value={query}
              onChangeText={text => {
                setQuery(text);
                setFilters({});
              }}
              placeholder="제목으로 검색하기"
              placeholderTextColor={colors.muted}
              style={styles.input}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')} style={styles.clear}>
                <LegacyIcon name="close" size={25} color={colors.background} />
              </Pressable>
            )}
          </View>
          <View style={styles.filters}>
            <ChipGroup
              label="퀄리티"
              options={[
                'basic',
                'standard',
                'good',
                'excellent',
                'masterpiece',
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
                검색 결과 {filtered.length}개
              </Text>
            )}
          </View>
          {!hasFilter && (
            <View style={styles.tabs}>
              <Pressable
                onPress={() => setTab('content')}
                style={[styles.tab, tab === 'content' && styles.activeTab]}
              >
                <Text style={styles.tabText}>제목</Text>
              </Pressable>
              <Pressable
                onPress={() => setTab('creator')}
                style={[styles.tab, tab === 'creator' && styles.activeTab]}
              >
                <Text style={styles.tabText}>제작자</Text>
              </Pressable>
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
      {showScrollTop && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="검색 화면 최상단으로 이동"
          style={styles.scrollTopButton}
          onPress={() => listRef.current?.scrollToOffset({ offset: 0, animated: true })}
        >
          <LegacyIcon name="up" size={28} color={colors.background} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 130 },
  searchBox: {
    height: 50,
    borderRadius: 5,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    marginTop: 70,
    marginHorizontal: 20,
    gap: 15,
  },
  input: { flex: 1, color: colors.text, fontSize: 15 },
  clear: {
    width: 40,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 10,
  },
  tab: {
    width: 110,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
    alignItems: 'center',
  },
  activeTab: { borderBottomColor: colors.muted },
  tabText: { color: colors.text, fontSize: 14 },
  filters: { marginTop: 30, marginBottom: 8 },
  filterRow: {
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 20,
  },
  filterLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    width: 70,
  },
  longFilterLabel: { width: 90 },
  chips: { gap: 15, paddingRight: 20 },
  chip: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    minWidth: 60,
    height: 30,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedChip: { backgroundColor: '#87888B' },
  chipText: { color: colors.text, fontSize: 14, fontWeight: '700' },
  resultCount: {
    color: colors.secondaryText,
    marginVertical: 8,
    marginLeft: 20,
  },
  gridRow: { justifyContent: 'space-between', paddingHorizontal: 20 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 50 },
  creatorList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 15,
  },
  creator: { alignItems: 'center', padding: 10 },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.surface,
  },
  creatorText: { color: colors.secondaryText, marginTop: 8 },
  scrollTopButton: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
});
