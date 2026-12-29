import React, { useId } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../../theme/colors';
import { getPosterUrl } from '../../utils/format';

// Hiển thị ảnh poster kèm lớp phủ tối dần bên dưới để chữ nổi bật hơn
export function MoviePoster({ movie, variant = 'poster', style }) {
  const gradientId = 'fade-' + useId().replace(/:/g, '');
  const imageUri = getPosterUrl(movie);
  const needsOverlay = variant === 'hero' || variant === 'detail';

  return (
    <View style={[{ overflow: 'hidden', backgroundColor: '#1d222c' }, style]} pointerEvents="none">
      {Boolean(imageUri) && (
        <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      )}
      {needsOverlay && (
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop
                offset={variant === 'detail' ? '0.52' : '0.25'}
                stopColor={colors.background}
                stopOpacity={variant === 'detail' ? '0' : '0.12'}
              />
              <Stop offset="1" stopColor={colors.background} stopOpacity="0.92" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
        </Svg>
      )}
    </View>
  );
}
