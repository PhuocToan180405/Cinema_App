import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useFetch } from '../../src/hooks/useFetch';
import { colors, commonStyles } from '../../src/theme/colors';
import { AppText } from '../../src/components/common/AppText';
import { AppIcon } from '../../src/components/common/AppIcon';
import { AppButton } from '../../src/components/common/AppButton';
import { LoadingView, MessageBox, Screen } from '../../src/components/common/ScreenLayout';
import { IconButton } from '../../src/components/common/IconButton';
import { MenuItem } from '../../src/components/common/MenuItem';
import { FeaturedMovieSlider } from '../../src/components/movie/FeaturedMovieSlider';
import { EventBannerSlider } from '../../src/components/movie/EventBannerSlider';
import { MovieCard } from '../../src/components/movie/MovieCard';
import { CinemaPickerModal } from '../../src/components/movie/CinemaPickerModal';
import { TrailerModal } from '../../src/components/movie/TrailerModal';

// Màn hình Trang chủ hiển thị phim nổi bật, banner ưu đãi, phim đang chiếu và sắp chiếu
export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const moviesQuery = useFetch('/movies', []);
  const cinemasQuery = useFetch('/cinemas', []);
  const eventsQuery = useFetch('/events', []);

  const [trailerMovie, setTrailerMovie] = useState(null);
  const [showCinemaPicker, setShowCinemaPicker] = useState(false);
  const [selectedCinemaId, setSelectedCinemaId] = useState(null);

  const movies = moviesQuery.data || [];
  const cinemas = cinemasQuery.data || [];
  const events = eventsQuery.data || [];

  const selectedCinema = cinemas.find((item) => item.id === selectedCinemaId) || cinemas[0] || null;

  // Lấy tối đa 5 phim đang chiếu làm slide phim nổi bật
  const showingMovies = movies.filter((movie) => movie.status === 'SHOWING');
  const featuredMovies = showingMovies.slice(0, 5);
  const allCityNames = cinemas.map((cinema) => cinema.city).filter(Boolean);
  const cityListText = Array.from(new Set(allCityNames)).join(', ');

  // Tải lại danh sách phim và banner sự kiện khi kéo làm mới
  function handleRefreshAll() {
    moviesQuery.reload();
    eventsQuery.reload();
  }

  return (
    <Screen>
      <View style={commonStyles.header}>
        <Pressable
          style={{ flex: 1, flexDirection: 'row', gap: 8, alignItems: 'center' }}
          onPress={() => setShowCinemaPicker(true)}
        >
          <AppIcon name="pin" color={colors.amber} />
          <View>
            <AppText style={{ fontSize: 9, color: colors.muted, marginBottom: 3 }}>
              RẠP CỦA BẠN
            </AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <AppText style={{ fontFamily: 'BeVietnamSemi', fontSize: 13 }}>
                {selectedCinema?.name || 'Chọn rạp'}
              </AppText>
              <AppIcon name="down" size={13} />
            </View>
          </View>
        </Pressable>

        <IconButton name="search" onPress={() => router.push('/explore')} />

        <Pressable onPress={() => router.push('/profile')} style={styles.avatar}>
          <AppText style={{ fontFamily: 'BeVietnamSemi', color: colors.amber }}>
            {user?.name?.[0] || 'C'}
          </AppText>
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={moviesQuery.loading && movies.length > 0}
            onRefresh={handleRefreshAll}
            tintColor={colors.amber}
          />
        }
      >
        <View style={{ paddingTop: 10, paddingHorizontal: 21, paddingBottom: 16 }}>
          <AppText
            style={{
              fontSize: 9,
              letterSpacing: 1.2,
              color: colors.amber,
              marginBottom: 7,
              fontFamily: 'BeVietnamSemi',
            }}
          >
            MỘT TẤM VÉ. NGÀN CẢM XÚC.
          </AppText>
          <AppText style={{ fontSize: 25, lineHeight: 35, fontFamily: 'BeVietnamSemi' }}>
            Tối nay, đi xem gì?
          </AppText>
        </View>

        {Boolean(moviesQuery.error) && (
          <View style={{ padding: 20, gap: 12 }}>
            <MessageBox error>{moviesQuery.error}</MessageBox>
            <AppButton title="Thử lại" onPress={handleRefreshAll} />
          </View>
        )}

        {moviesQuery.loading && movies.length === 0 && <LoadingView />}

        {/* Slide lướt qua lại nhiều phim nổi bật */}
        <FeaturedMovieSlider movies={featuredMovies} onOpenTrailer={setTrailerMovie} />

        <Pressable onPress={() => router.push('/chat')} style={styles.aiBanner}>
          <AppIcon name="spark" size={24} color={colors.amber} />
          <View style={{ flex: 1 }}>
            <AppText style={{ fontSize: 12, fontFamily: 'BeVietnamMedium' }}>
              Để AI chọn phim cùng bạn
            </AppText>
            <AppText style={{ fontSize: 10, color: colors.muted, marginTop: 4 }}>
              Gợi ý phim & suất chiếu phù hợp trong vài giây.
            </AppText>
          </View>
          <AppText style={{ color: colors.amber }}>↗</AppText>
        </Pressable>

        {/* Banner sự kiện & ưu đãi dạng slide ảnh */}
        {events.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <AppText style={styles.sectionTitle}>Sự kiện & Ưu đãi</AppText>
            </View>
            <EventBannerSlider events={events} />
          </>
        )}

        <View style={styles.sectionHeader}>
          <AppText style={styles.sectionTitle}>Đang chiếu</AppText>
          <Pressable onPress={() => router.push('/explore')}>
            <AppText style={{ color: colors.amber, fontSize: 11 }}>Xem tất cả →</AppText>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, gap: 12 }}
        >
          {showingMovies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <AppText style={styles.sectionTitle}>Hệ thống rạp</AppText>
        </View>

        <View style={{ paddingHorizontal: 20, paddingBottom: 24 }}>
          <View style={commonStyles.menuList}>
            <MenuItem
              last
              icon="building"
              title="Khám phá các rạp Cinema"
              subtitle={
                cinemas.length > 0
                  ? `${cinemas.length} chi nhánh tại ${cityListText}`
                  : 'Chọn chi nhánh gần bạn'
              }
              onPress={() => setShowCinemaPicker(true)}
            />
          </View>
        </View>
      </ScrollView>

      <CinemaPickerModal
        visible={showCinemaPicker}
        onClose={() => setShowCinemaPicker(false)}
        cinemas={cinemas}
        selectedCinemaId={selectedCinema?.id}
        onSelect={setSelectedCinemaId}
      />

      <TrailerModal
        fromHome
        visible={Boolean(trailerMovie)}
        movie={trailerMovie}
        onClose={() => setTrailerMovie(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: '#2e2519',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiBanner: {
    marginTop: 15,
    marginHorizontal: 20,
    marginBottom: 8,
    padding: 13,
    borderWidth: 1,
    borderColor: '#4a3925',
    backgroundColor: '#211c16',
    borderRadius: 12,
    flexDirection: 'row',
    gap: 11,
    alignItems: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 17,
    paddingHorizontal: 21,
    paddingBottom: 13,
  },
  sectionTitle: {
    fontFamily: 'BeVietnamSemi',
    fontSize: 15,
  },
});
