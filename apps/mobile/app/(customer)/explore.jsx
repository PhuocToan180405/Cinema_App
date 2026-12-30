import React, { useState } from 'react';
import { FlatList, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { useFetch } from '../../src/hooks/useFetch';
import { colors, commonStyles } from '../../src/theme/colors';
import { AppText } from '../../src/components/common/AppText';
import { AppIcon } from '../../src/components/common/AppIcon';
import { AppButton } from '../../src/components/common/AppButton';
import {
  EmptyState,
  Header,
  LoadingView,
  MessageBox,
  Screen,
} from '../../src/components/common/ScreenLayout';
import { Chip } from '../../src/components/common/Chip';
import { MovieCard } from '../../src/components/movie/MovieCard';

const GENRE_OPTIONS = [
  'Tất cả',
  'Hành động',
  'Khoa học viễn tưởng',
  'Hoạt hình',
  'Kinh dị',
  'Tâm lý',
  'Chính kịch',
  'Phiêu lưu',
  'Gia đình',
  'Hài',
  'Bí ẩn',
];

// Màn hình Khám phá giúp tìm kiếm và lọc phim theo thể loại
export default function ExploreScreen() {
  const { width } = useWindowDimensions();
  const [searchText, setSearchText] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('Tất cả');

  const queryString =
    '/movies?q=' +
    encodeURIComponent(searchText) +
    (selectedGenre === 'Tất cả' ? '' : '&genre=' + encodeURIComponent(selectedGenre));

  const moviesQuery = useFetch(queryString, []);
  const movies = moviesQuery.data || [];

  return (
    <Screen>
      <Header title="Khám phá" subtitle="Tìm bộ phim dành cho bạn" />

      <View style={{ paddingHorizontal: 20 }}>
        <View
          style={{
            height: 46,
            borderWidth: 1,
            borderColor: '#2b323e',
            borderRadius: 11,
            backgroundColor: colors.surface,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 9,
            paddingHorizontal: 13,
            marginBottom: 15,
          }}
        >
          <AppIcon name="search" size={18} color={colors.muted} />
          <TextInput
            placeholder="Tìm phim, thể loại..."
            placeholderTextColor={colors.muted}
            value={searchText}
            maxLength={80}
            onChangeText={setSearchText}
            style={[
              commonStyles.input,
              { borderWidth: 0, padding: 0, flex: 1, backgroundColor: 'transparent' },
            ]}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 3 }}
        >
          {GENRE_OPTIONS.map((genre) => (
            <Chip
              key={genre}
              active={selectedGenre === genre}
              onPress={() => setSelectedGenre(genre)}
            >
              {genre}
            </Chip>
          ))}
        </ScrollView>

        <AppText style={{ fontSize: 11, color: colors.muted, marginTop: 18, marginBottom: 14 }}>
          {movies.length} bộ phim đang chờ bạn
        </AppText>
      </View>

      {moviesQuery.error ? (
        <View style={{ padding: 20, gap: 12 }}>
          <MessageBox error>{moviesQuery.error}</MessageBox>
          <AppButton title="Thử lại" onPress={moviesQuery.reload} />
        </View>
      ) : moviesQuery.loading && movies.length === 0 ? (
        <LoadingView />
      ) : (
        <FlatList
          data={movies}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={{ gap: 13 }}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 22, gap: 22 }}
          refreshing={moviesQuery.loading}
          onRefresh={moviesQuery.reload}
          renderItem={({ item }) => <MovieCard movie={item} grid width={(width - 53) / 2} />}
          ListEmptyComponent={
            <EmptyState
              title="Chưa tìm thấy phim"
              description="Thử tên phim khác hoặc xóa bộ lọc tìm kiếm."
              actionTitle="Xóa tìm kiếm"
              onAction={() => {
                setSearchText('');
                setSelectedGenre('Tất cả');
              }}
            />
          }
        />
      )}
    </Screen>
  );
}
