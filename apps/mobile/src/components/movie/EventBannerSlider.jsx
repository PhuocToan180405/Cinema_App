import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { colors, commonStyles } from '../../theme/colors';
import { AppText } from '../common/AppText';
import { BottomSheet } from '../common/BottomSheet';
import { MoviePoster } from './MoviePoster';

// Banner sự kiện & ưu đãi của rạp dạng slide ảnh ngang
export function EventBannerSlider({ events = [] }) {
  const { width: screenWidth } = useWindowDimensions();
  const scrollViewRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const slideWidth = Math.max(280, screenWidth - 40);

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

  function handleSelectDot(index) {
    setActiveIndex(index);
    scrollViewRef.current?.scrollTo({ x: index * slideWidth, animated: true });
  }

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
      <View style={[styles.bannerFrame, { width: slideWidth }]}>
        <ScrollView
          ref={scrollViewRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          {events.map((eventItem) => (
            <Pressable
              key={eventItem.id}
              onPress={() => setSelectedEvent(eventItem)}
              style={[styles.bannerSlide, { width: slideWidth }]}
            >
              <MoviePoster
                movie={{ posterPath: eventItem.imagePath }}
                variant="hero"
                style={StyleSheet.absoluteFill}
              />

              <View style={styles.badge}>
                <AppText style={{ fontSize: 9, fontFamily: 'BeVietnamSemi', color: '#1c1710' }}>
                  SỰ KIỆN & ƯU ĐÃI
                </AppText>
              </View>

              <View style={styles.bannerTextBox}>
                <AppText
                  numberOfLines={2}
                  style={{
                    fontFamily: 'BeVietnamBold',
                    fontSize: 14,
                    lineHeight: 20,
                    color: '#ffffff',
                  }}
                >
                  {eventItem.title}
                </AppText>
                {Boolean(eventItem.description) && (
                  <AppText
                    numberOfLines={2}
                    style={{ fontSize: 11, color: '#d8dde6', marginTop: 4, lineHeight: 15 }}
                  >
                    {eventItem.description}
                  </AppText>
                )}
              </View>
            </Pressable>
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

      <BottomSheet
        title={selectedEvent?.title || 'Chi tiết sự kiện'}
        visible={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
      >
        {selectedEvent && (
          <View style={{ gap: 14 }}>
            <MoviePoster
              movie={{ posterPath: selectedEvent.imagePath }}
              variant="thumbnail"
              style={{ width: '100%', height: 170, borderRadius: 12 }}
            />
            <AppText style={{ fontSize: 14, lineHeight: 23 }}>
              {selectedEvent.description || 'Chương trình ưu đãi đặc biệt đang diễn ra tại Cinema.'}
            </AppText>
            <AppText style={commonStyles.mutedText}>
              Áp dụng tại hệ thống rạp Cinema. Vui lòng xuất trình vé điện tử tại quầy khi cần.
            </AppText>
          </View>
        )}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  bannerFrame: {
    height: 165,
    alignSelf: 'center',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  bannerSlide: {
    height: 165,
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: colors.amber,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  bannerTextBox: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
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
