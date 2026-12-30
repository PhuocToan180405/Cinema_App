import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../theme/colors';
import { AppText } from '../common/AppText';
import { AppButton } from '../common/AppButton';
import { MoviePoster } from './MoviePoster';

// Slide lướt ngang các phim nổi bật ở đầu Trang chủ
export function FeaturedMovieSlider({ movies = [], onOpenTrailer }) {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const scrollViewRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const slideWidth = Math.max(280, screenWidth - 38);

  // Tự động chuyển slide mỗi 5 giây nếu có từ 2 phim nổi bật trở lên
  useEffect(() => {
    if (movies.length <= 1) return;

    const timer = setInterval(() => {
      setActiveIndex((currentIndex) => {
        const nextIndex = (currentIndex + 1) % movies.length;
        scrollViewRef.current?.scrollTo({ x: nextIndex * slideWidth, animated: true });
        return nextIndex;
      });
    }, 5000);

    return () => clearInterval(timer);
  }, [movies.length, slideWidth]);

  if (movies.length === 0) {
    return null;
  }

  // Cuộn slider phim nổi bật đến vị trí chấm tròn được bấm
  function handleSelectDot(index) {
    setActiveIndex(index);
    scrollViewRef.current?.scrollTo({ x: index * slideWidth, animated: true });
  }

  // Cập nhật chỉ số phim nổi bật hiện tại khi người dùng vuốt ngang
  function handleScroll(event) {
    const offsetX = event.nativeEvent.contentOffset.x;
    const calculatedIndex = Math.round(offsetX / slideWidth);
    if (
      calculatedIndex >= 0 &&
      calculatedIndex < movies.length &&
      calculatedIndex !== activeIndex
    ) {
      setActiveIndex(calculatedIndex);
    }
  }

  return (
    <View>
      <View style={[styles.sliderFrame, { width: slideWidth }]}>
        <ScrollView
          ref={scrollViewRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          {movies.map((movie) => (
            <View key={movie.id} style={[styles.slideCard, { width: slideWidth }]}>
              <MoviePoster movie={movie} variant="hero" style={StyleSheet.absoluteFill} />

              <View style={styles.featuredBadge}>
                <View style={styles.amberDot} />
                <AppText style={{ fontSize: 8, letterSpacing: 1.6, color: '#ffe0b4' }}>
                  PHIM NỔI BẬT
                </AppText>
              </View>

              <View style={styles.heroCopy}>
                {Boolean(movie.tagline) && (
                  <AppText
                    style={{
                      fontSize: 8,
                      letterSpacing: 3.5,
                      marginBottom: 6,
                      color: '#e3c7a7',
                    }}
                  >
                    {movie.tagline}
                  </AppText>
                )}

                <AppText
                  numberOfLines={2}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={{
                    fontFamily: 'BeVietnamBold',
                    fontSize: 22,
                    letterSpacing: 0.5,
                    lineHeight: 28,
                  }}
                >
                  {movie.title.toLocaleUpperCase('vi')}
                </AppText>

                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 8 }}>
                  <AppText style={styles.ageTag}>{movie.ageRating}</AppText>
                  <AppText style={styles.metaText}>{movie.genre}</AppText>
                  <AppText style={styles.metaText}>·</AppText>
                  <AppText style={styles.metaText}>{movie.durationMinutes} phút</AppText>
                </View>

                <View style={{ flexDirection: 'row', gap: 9, marginTop: 15 }}>
                  <AppButton
                    style={{ flex: 1, minHeight: 38 }}
                    textStyle={{ fontSize: 10 }}
                    title="Đặt vé ngay"
                    icon="ticket"
                    onPress={() => router.push('/movie/' + movie.id)}
                  />
                  <AppButton
                    secondary
                    textStyle={{ fontSize: 10 }}
                    title="Trailer"
                    icon="play"
                    style={styles.trailerButton}
                    onPress={() => onOpenTrailer(movie)}
                  />
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>

      {movies.length > 1 && (
        <View style={styles.dotsRow}>
          {movies.map((movie, index) => {
            const isActive = index === activeIndex;
            return (
              <Pressable
                key={movie.id}
                onPress={() => handleSelectDot(index)}
                hitSlop={8}
                style={[styles.dot, isActive && styles.dotActive]}
              />
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sliderFrame: {
    height: 290,
    alignSelf: 'center',
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: '#30291f',
  },
  slideCard: {
    height: 290,
    position: 'relative',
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
    width: 5,
    height: 5,
    borderRadius: 3,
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
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#3a4252',
  },
  dotActive: {
    width: 18,
    backgroundColor: colors.amber,
  },
});
