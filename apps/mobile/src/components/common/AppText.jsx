import React from 'react';
import { Text } from 'react-native';
import { commonStyles } from '../../theme/colors';

// Thành phần chữ chuẩn áp dụng font và màu mặc định của ứng dụng
export function AppText({ children, style, ...props }) {
  return (
    <Text style={[commonStyles.text, style]} {...props}>
      {children}
    </Text>
  );
}
