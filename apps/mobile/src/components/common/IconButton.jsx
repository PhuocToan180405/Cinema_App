import React from 'react';
import { Pressable } from 'react-native';
import { colors, commonStyles } from '../../theme/colors';
import { AppIcon } from './AppIcon';

// Nút bấm dạng biểu tượng (có tùy chọn khung viền)
export function IconButton({
  name,
  onPress,
  color = colors.text,
  outlined = false,
  disabled = false,
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={[
        commonStyles.iconButton,
        outlined && {
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 12,
          backgroundColor: colors.surface,
        },
      ]}
    >
      <AppIcon name={name} color={color} />
    </Pressable>
  );
}
