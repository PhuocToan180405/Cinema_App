import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { AppText } from './AppText';
import { AppIcon } from './AppIcon';

// Nút bấm chuẩn toàn ứng dụng, hỗ trợ trạng thái tải và kiểu phụ
export function AppButton({
  title,
  onPress,
  secondary = false,
  loading = false,
  disabled = false,
  icon,
  iconRight,
  textStyle,
  style,
}) {
  const isDisabled = disabled || loading;
  let iconColor = '#1c1710';
  if (disabled) {
    iconColor = '#8c919c';
  } else if (secondary) {
    iconColor = colors.text;
  }

  return (
    <Pressable
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        pressed && { opacity: 0.8 },
        style,
        disabled && styles.disabled,
        loading && { opacity: 0.6 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={secondary ? colors.amber : colors.background} />
      ) : (
        <>
          {icon && <AppIcon name={icon} size={18} color={iconColor} />}
          <AppText
            style={[
              styles.buttonText,
              secondary && { color: colors.text },
              textStyle,
              disabled && { color: '#8c919c' },
            ]}
          >
            {title}
          </AppText>
          {iconRight && <AppIcon name={iconRight} size={18} color={iconColor} />}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: colors.amber,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonText: {
    fontFamily: 'BeVietnamSemi',
    color: '#1c1710',
    fontSize: 12,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  disabled: {
    backgroundColor: '#33343a',
  },
});
