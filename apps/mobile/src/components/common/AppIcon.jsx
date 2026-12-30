import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../../theme/colors';
import { iconPaths } from './iconPaths';

// Hiển thị biểu tượng vector SVG theo tên icon được định nghĩa sẵn
export function AppIcon({ name, size = 22, color = colors.text }) {
  const pathData = iconPaths[name] || iconPaths.info;

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <Path
        d={pathData}
        fill="none"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
