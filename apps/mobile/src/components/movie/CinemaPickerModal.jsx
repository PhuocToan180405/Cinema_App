import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, commonStyles } from '../../theme/colors';
import { AppText } from '../common/AppText';
import { AppIcon } from '../common/AppIcon';

// Dropdown chọn rạp xổ thẳng ngay bên dưới thanh chọn rạp (không trồi từ dưới lên)
export function CinemaPickerModal({
  visible,
  onClose,
  cinemas = [],
  selectedCinemaId,
  onSelect,
  topOffset = 64,
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, { paddingTop: insets.top + topOffset }]}>
        <Pressable onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.dropdownBox}>
          {cinemas.map((cinema, index) => {
            const isSelected = cinema.id === selectedCinemaId;
            const isLast = index === cinemas.length - 1;

            return (
              <Pressable
                key={cinema.id}
                onPress={() => {
                  onSelect(cinema.id);
                  onClose();
                }}
                style={[
                  styles.itemRow,
                  isSelected && styles.itemRowActive,
                  isLast && { borderBottomWidth: 0 },
                ]}
              >
                <AppIcon
                  name={isSelected ? 'check' : 'building'}
                  size={18}
                  color={isSelected ? colors.amber : colors.muted}
                />
                <View style={{ flex: 1 }}>
                  <AppText
                    style={{
                      fontFamily: isSelected ? 'BeVietnamSemi' : 'BeVietnam',
                      color: isSelected ? colors.amber : colors.text,
                    }}
                  >
                    {cinema.name}
                  </AppText>
                  <AppText style={[commonStyles.mutedText, { marginTop: 3 }]}>
                    {cinema.address}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#00000080',
    paddingHorizontal: 18,
    justifyContent: 'flex-start',
  },
  dropdownBox: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#343c49',
    backgroundColor: '#141922',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 10,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderColor: '#232934',
  },
  itemRowActive: {
    backgroundColor: '#262018',
  },
});
