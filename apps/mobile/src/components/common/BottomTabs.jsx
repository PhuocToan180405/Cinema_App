import React from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { AppText } from './AppText';
import { AppIcon } from './AppIcon';

// Thanh điều hướng tab cố định ở đáy màn hình
export function BottomTabs({ state, descriptors, emitter, navigateToTab, navigation }) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: '#0e1118',
        borderTopWidth: 1,
        borderColor: '#252a33',
        paddingTop: 10,
        paddingHorizontal: 10,
        paddingBottom: Math.max(12, insets.bottom + 4),
      }}
    >
      {state.routes.map((route, index) => {
        const options = descriptors[route.key].options;
        const isActive = state.index === index;

        // Chuyển sang tab được bấm nếu không phải tab đang mở
        function handlePress() {
          if (isActive) return;

          if (emitter && navigateToTab) {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!event.defaultPrevented) {
              navigateToTab(route.key);
            }
          } else if (navigation) {
            navigation.navigate(route.name);
          }
        }

        return (
          <Pressable
            key={route.key}
            onPress={handlePress}
            style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 2 }}
          >
            <AppIcon
              name={options.cinemaIcon}
              size={21}
              color={isActive ? colors.amber : '#939cae'}
            />
            <AppText style={{ fontSize: 10, color: isActive ? colors.amber : '#939cae' }}>
              {options.title}
            </AppText>
            <View
              style={{
                height: 3,
                width: 14,
                borderRadius: 2,
                backgroundColor: isActive ? colors.amber : 'transparent',
                marginTop: 2,
              }}
            />
          </Pressable>
        );
      })}
    </View>
  );
}
