import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, commonStyles } from '../../theme/colors';
import { AppText } from './AppText';
import { AppIcon } from './AppIcon';

// Một dòng mục chọn trong danh sách cài đặt / menu
export function MenuItem({ icon, title, subtitle, onPress, last = false }) {
  return (
    <Pressable onPress={onPress} style={[styles.menuItem, last && { borderBottomWidth: 0 }]}>
      <AppIcon name={icon} size={18} color={colors.muted} />
      <View style={{ flex: 1 }}>
        <AppText>{title}</AppText>
        {Boolean(subtitle) && (
          <AppText style={[commonStyles.mutedText, { marginTop: 4 }]}>{subtitle}</AppText>
        )}
      </View>
      <AppIcon name="chevron" size={15} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderColor: '#232934',
  },
});
