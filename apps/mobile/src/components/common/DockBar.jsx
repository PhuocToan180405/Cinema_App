import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { AppText } from './AppText';
import { AppButton } from './AppButton';

// Thanh hành động cố định dưới đáy màn hình (hiện tổng tiền + nút Tiếp tục)
export function DockBar({ label, children, buttonTitle, onPress, disabled }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.dock, { paddingBottom: Math.max(23, insets.bottom + 8) }]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText style={{ fontSize: 11, color: colors.muted, marginBottom: 4 }}>{label}</AppText>
        {children}
      </View>
      <AppButton
        title={buttonTitle}
        iconRight="arrow"
        onPress={onPress}
        disabled={disabled}
        style={{ minWidth: 148 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    paddingTop: 13,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#10141c',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
});
