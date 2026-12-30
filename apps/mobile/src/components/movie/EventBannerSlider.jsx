import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { colors } from '../../theme/colors';
import { MoviePoster } from './MoviePoster';

// Banner sự kiện & ưu đãi của rạp dạng slide ảnh ngang thuần (ảnh thiết kế sẵn)
export function EventBannerSlider({ events = [] }) {
  const { width: screenWidth } = useWindowDimensions();
  const scrollViewRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const slideWidth = Math.max(280, screenWidth - 40);
  const slideHeight = Math.round((slideWidth * 9) / 16);

  // Tự động lướt banner sự kiện mỗi 4.5 giây
  useEffect(() => {
    if (events.length <= 1) return;

    const timer = setInterval(() => {
      setActiveIndex((currentIndex) => {
        const nextIndex = (currentIndex + 1) % events.length;
        scrollViewRef.current?.scrollTo({ x: nextIndex * slideWidth, animated: true });
        return nextIndex;
      });
    }, 4500);

    return () => clearInterval(timer);
  }, [events.length, slideWidth]);

  if (events.length === 0) {
    return null;
  }

  // Cuộn băng chuyền banner đến vị trí chấm tròn được bấm
  function handleSelectDot(index) {
    setActiveIndex(index);
    scrollViewRef.current?.scrollTo({ x: index * slideWidth, animated: true });
  }

  // Cập nhật chỉ số banner đang hiển thị khi người dùng vuốt ngang
  function handleScroll(event) {
    const offsetX = event.nativeEvent.contentOffset.x;
    const calculatedIndex = Math.round(offsetX / slideWidth);
    if (
      calculatedIndex >= 0 &&
      calculatedIndex < events.length &&
      calculatedIndex !== activeIndex
    ) {
      setActiveIndex(calculatedIndex);
    }
  }

  return (
    <View style={{ marginBottom: 6 }}>
      <View style={[styles.bannerFrame, { width: slideWidth, height: slideHeight }]}>
        <ScrollView
          ref={scrollViewRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          {events.map((eventItem) => (
            <View key={eventItem.id} style={{ width: slideWidth, height: slideHeight }}>
              <MoviePoster
                movie={{ posterPath: eventItem.imagePath }}
                variant="thumbnail"
                style={StyleSheet.absoluteFill}
              />
            </View>
          ))}
        </ScrollView>
      </View>

      {events.length > 1 && (
        <View style={styles.dotsRow}>
          {events.map((eventItem, index) => {
            const isActive = index === activeIndex;
            return (
              <Pressable
                key={eventItem.id}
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
  bannerFrame: {
    alignSelf: 'center',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 9,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#3a4252',
  },
  dotActive: {
    width: 16,
    backgroundColor: colors.amber,
  },
});
