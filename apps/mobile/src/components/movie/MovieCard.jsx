import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../theme/colors';
import { AppText } from '../common/AppText';
import { MoviePoster } from './MoviePoster';

// Thẻ phim hiển thị poster, độ tuổi, tên phim và mở chi tiết khi bấm
export function MovieCard({ movie, width = 135, grid = false }) {
  const router = useRouter();

  return (
    <Pressable
      onPress={() => router.push('/movie/' + movie.id)}
      style={{ width, justifyContent: 'center' }}
    >
      <View
        style={{
          height: grid ? 235 : 195,
          borderRadius: 10,
          overflow: 'hidden',
          backgroundColor: colors.elevated,
        }}
      >
        <MoviePoster movie={movie} style={StyleSheet.absoluteFill} />
        <AppText style={styles.ageBadge}>{movie.ageRating}</AppText>
      </View>

      <AppText
        numberOfLines={2}
        style={{ fontFamily: 'BeVietnamSemi', fontSize: 13, marginTop: 9 }}
      >
        {movie.title}
      </AppText>
      <AppText numberOfLines={1} style={{ fontSize: 11, color: colors.muted, marginTop: 4 }}>
        {movie.genre} · {movie.durationMinutes} phút
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ageBadge: {
    position: 'absolute',
    top: 9,
    left: 9,
    backgroundColor: '#070b10a8',
    fontSize: 10,
    borderRadius: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
});
