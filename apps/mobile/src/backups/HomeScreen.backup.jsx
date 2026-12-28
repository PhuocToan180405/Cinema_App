import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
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
import { MoviePoster } from '../../src/components/movie/MoviePoster';
import { MovieCard } from '../../src/components/movie/MovieCard';
import { CinemaPickerModal } from '../../src/components/movie/CinemaPickerModal';
import { TrailerModal } from '../../src/components/movie/TrailerModal';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const moviesQuery = useFetch('/movies', []);
  const cinemasQuery = useFetch('/cinemas', []);

  const [showTrailer, setShowTrailer] = useState(false);
  const [showCinemaPicker, setShowCinemaPicker] = useState(false);
  const [selectedCinemaId, setSelectedCinemaId] = useState(null);

  const movies = moviesQuery.data || [];
  const cinemas = cinemasQuery.data || [];
  const selectedCinema =
    cinemas.find((item) => item.id === selectedCinemaId) || cinemas[0] || null;
  const featuredMovie = movies[0] || null;
  const otherShowingMovies = movies.filter(
    (movie) => movie.id !== featuredMovie?.id && movie.status === 'SHOWING',
  );

  const cityListText = [...new Set(cinemas.map((cinema) => cinema.city))].join(', ');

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
            onRefresh={moviesQuery.reload}
            tintColor={colors.amber}
          />
        }
      >
        <View style={{ paddingTop: 10, paddingHorizontal: 21, paddingBottom: 18 }}>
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
            <AppButton title="Thử lại" onPress={moviesQuery.reload} />
          </View>
        )}

        {moviesQuery.loading && movies.length === 0 && <LoadingView />}

        {featuredMovie && (
          <View style={styles.heroCard}>
            <MoviePoster movie={featuredMovie} variant="hero" style={StyleSheet.absoluteFill} />
            <View style={styles.featuredBadge}>
              <View style={styles.amberDot} />
              <AppText style={{ fontSize: 8, letterSpacing: 1.6, color: '#ffe0b4' }}>
                LỰA CHỌN TUẦN NÀY
              </AppText>
            </View>

            <View style={styles.heroCopy}>
              {Boolean(featuredMovie.tagline) && (
                <AppText style={{ fontSize: 8, letterSpacing: 3.5, marginBottom: 6, color: '#e3c7a7' }}>
                  {featuredMovie.tagline}
                </AppText>
              )}
              <AppText
                style={{
                  fontFamily: 'BeVietnamHeavy',
                  fontSize: 36,
                  letterSpacing: 2,
                  lineHeight: 42,
                }}
              >
                {featuredMovie.title.toLocaleUpperCase('vi')}
              </AppText>

              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 9 }}>
                <AppText style={styles.ageTag}>{featuredMovie.ageRating}</AppText>
                <AppText style={styles.metaText}>{featuredMovie.genre}</AppText>
                <AppText style={styles.metaText}>·</AppText>
                <AppText style={styles.metaText}>{featuredMovie.durationMinutes} phút</AppText>
              </View>

              <View style={{ flexDirection: 'row', gap: 9, marginTop: 17 }}>
                <AppButton
                  style={{ flex: 1, minHeight: 38 }}
                  textStyle={{ fontSize: 10 }}
                  title="Đặt vé ngay"
                  icon="ticket"
                  onPress={() => router.push('/movie/' + featuredMovie.id)}
                />
                <AppButton
                  secondary
                  textStyle={{ fontSize: 10 }}
                  title="Trailer"
                  icon="play"
                  style={styles.trailerButton}
                  onPress={() => setShowTrailer(true)}
                />
              </View>
            </View>
          </View>
        )}

        <Pressable onPress={() => router.push('/chat')} style={styles.aiBanner}>
          <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="ai-banner-bg" x1="0" y1="0" x2="1" y2="0.3">
                <Stop offset="0" stopColor="#282116" />
                <Stop offset="0.78" stopColor="#171a20" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#ai-banner-bg)" />
          </Svg>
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
          {otherShowingMovies.map((movie) => (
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
        visible={showTrailer}
        movie={featuredMovie}
        onClose={() => setShowTrailer(false)}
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
  heroCard: {
    height: 290,
    marginHorizontal: 19,
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: '#30291f',
  },
  featuredBadge: {
    position: 'absolute',
    top: 16,
    left: 17,
    flexDirection: 'row',
    gap: 7,
    alignItems: 'center',
  },
  amberDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.amber,
  },
  heroCopy: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
  },
  metaText: {
    fontSize: 11,
    color: '#ddd7d0',
  },
  ageTag: {
    fontSize: 10,
    color: '#ddd7d0',
    borderWidth: 1,
    borderColor: '#ffffff55',
    borderRadius: 3,
    paddingVertical: 2,
    paddingHorizontal: 5,
  },
  trailerButton: {
    backgroundColor: 'transparent',
    minHeight: 38,
    borderColor: '#ffffff35',
    paddingHorizontal: 13,
  },
  aiBanner: {
    marginTop: 15,
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 13,
    borderWidth: 1,
    borderColor: '#4a3925',
    borderRadius: 12,
    overflow: 'hidden',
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
