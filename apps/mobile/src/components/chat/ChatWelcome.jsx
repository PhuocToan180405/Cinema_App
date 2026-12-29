import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../../theme/colors';
import { AppText } from '../common/AppText';
import { AppIcon } from '../common/AppIcon';

const QUICK_PROMPTS = [
  { icon: 'moon', text: 'Hẹn hò 2 người tối nay nên xem phim gì, có ghế đôi không?' },
  { icon: 'people', text: 'Gợi ý phim cho gia đình có trẻ nhỏ xem cuối tuần' },
  { icon: 'star', text: 'Có phim nào của đạo diễn Christopher Nolan hoặc diễn viên nổi tiếng?' },
  { icon: 'clock', text: 'Rạp đang có ưu đãi gì và giá vé bao nhiêu?' },
];

// Màn hình chào khi chưa có tin nhắn và 4 câu hỏi gợi ý nhanh
export function ChatWelcome({ onSelectPrompt }) {
  return (
    <>
      <View style={styles.heroBox}>
        <View style={styles.iconCircle}>
          <AppIcon name="spark" size={30} color={colors.amber} />
        </View>

        <AppText style={styles.heading}>
          Hôm nay bạn muốn{'\n'}
          <AppText style={[styles.heading, { color: colors.amber }]}>xem bộ phim nào?</AppText>
        </AppText>

        <AppText style={styles.subtitle}>
          Hỏi trợ lý về thể loại, người đi cùng hoặc khung giờ bạn thích.
        </AppText>
      </View>

      <View style={styles.promptGrid}>
        {QUICK_PROMPTS.map((item) => (
          <Pressable
            key={item.text}
            onPress={() => onSelectPrompt(item.text)}
            style={styles.promptCard}
          >
            <AppIcon name={item.icon} color={colors.amber} size={17} />
            <AppText style={{ fontSize: 12, lineHeight: 20 }}>{item.text}</AppText>
          </Pressable>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  heroBox: {
    paddingTop: 28,
    paddingBottom: 22,
    alignItems: 'center',
  },
  iconCircle: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: '#2c2216',
    borderWidth: 1,
    borderColor: '#725638',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  heading: {
    textAlign: 'center',
    fontSize: 22,
    lineHeight: 33,
    fontFamily: 'BeVietnamSemi',
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 13,
    color: colors.muted,
    marginTop: 10,
  },
  promptGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginTop: 12,
  },
  promptCard: {
    width: '48.5%',
    minHeight: 78,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 11,
    padding: 13,
    gap: 8,
  },
});
