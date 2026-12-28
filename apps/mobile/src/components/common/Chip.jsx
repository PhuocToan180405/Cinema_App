import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { AppText } from './AppText';

// Thẻ lọc nhỏ (dùng để lọc thể loại, trạng thái đơn, phân quyền)
export function Chip({ children, active = false, onPress, style }) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        active && { backgroundColor: '#302619', borderColor: '#8b6737' },
        style,
      ]}
    >
      <AppText style={{ fontSize: 11, color: active ? colors.amber : colors.muted }}>
        {children}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    paddingVertical: 9,
    paddingHorizontal: 13,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 8,
  },
});
