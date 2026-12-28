import React from 'react';
import { Text } from 'react-native';
import { commonStyles } from '../../theme/colors';

export function AppText({ children, style, ...props }) {
  return (
    <Text style={[commonStyles.text, style]} {...props}>
      {children}
    </Text>
  );
}
