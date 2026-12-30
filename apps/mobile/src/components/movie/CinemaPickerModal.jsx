import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, commonStyles } from '../../theme/colors';
import { AppText } from '../common/AppText';
import { AppIcon } from '../common/AppIcon';

// Chọn rạp có tìm kiếm + lọc theo Tỉnh/Thành phố và Phường/Khu vực (mở rộng đa chi nhánh)
export function CinemaPickerModal({
  visible,
  onClose,
  cinemas = [],
  selectedCinemaId,
  onSelect,
  topOffset = 64,
}) {
  const insets = useSafeAreaInsets();
  const [selectedCity, setSelectedCity] = useState('Tất cả');
  const [selectedWard, setSelectedWard] = useState('Tất cả');
  const [searchText, setSearchText] = useState('');

  const cities = useMemo(() => {
    const cityNames = cinemas.map((cinema) => cinema.city).filter(Boolean);
    const uniqueCities = Array.from(new Set(cityNames));
    return ['Tất cả', ...uniqueCities];
  }, [cinemas]);

  const wards = useMemo(() => {
    let cinemasInCity = cinemas;
    if (selectedCity !== 'Tất cả') {
      cinemasInCity = cinemas.filter((cinema) => cinema.city === selectedCity);
    }
    const wardNames = cinemasInCity.map((cinema) => cinema.ward).filter(Boolean);
    const uniqueWards = Array.from(new Set(wardNames));
    if (uniqueWards.length === 0) return [];
    return ['Tất cả', ...uniqueWards];
  }, [cinemas, selectedCity]);

  const filteredCinemas = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    return cinemas.filter((cinema) => {
      if (selectedCity !== 'Tất cả' && cinema.city !== selectedCity) return false;
      if (selectedWard !== 'Tất cả' && cinema.ward !== selectedWard) return false;
      if (keyword) {
        const searchableText =
          `${cinema.name} ${cinema.address} ${cinema.ward || ''} ${cinema.city}`.toLowerCase();
        if (!searchableText.includes(keyword)) return false;
      }
      return true;
    });
  }, [cinemas, selectedCity, selectedWard, searchText]);

  // Chọn tỉnh/thành mới và đặt lại bộ lọc phường về Tất cả
  function handleSelectCity(city) {
    setSelectedCity(city);
    setSelectedWard('Tất cả');
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, { paddingTop: insets.top + topOffset }]}>
        <Pressable onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.dropdownBox}>
          <View style={styles.filterSection}>
            <View style={styles.searchRow}>
              <AppIcon name="search" size={16} color={colors.muted} />
              <TextInput
                value={searchText}
                onChangeText={setSearchText}
                placeholder="Tìm tên rạp, phường, đường..."
                placeholderTextColor={colors.muted}
                style={styles.searchInput}
              />
              {Boolean(searchText) && (
                <Pressable onPress={() => setSearchText('')} style={{ padding: 4 }}>
                  <AppIcon name="close" size={14} color={colors.muted} />
                </Pressable>
              )}
            </View>

            {cities.length > 2 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {cities.map((city) => {
                  const active = selectedCity === city;
                  return (
                    <Pressable
                      key={city}
                      onPress={() => handleSelectCity(city)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <AppText style={[styles.chipText, active && styles.chipTextActive]}>
                        {city}
                      </AppText>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            {selectedCity !== 'Tất cả' && wards.length > 2 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {wards.map((ward) => {
                  const active = selectedWard === ward;
                  return (
                    <Pressable
                      key={ward}
                      onPress={() => setSelectedWard(ward)}
                      style={[styles.subChip, active && styles.subChipActive]}
                    >
                      <AppText style={[styles.subChipText, active && styles.subChipTextActive]}>
                        {ward === 'Tất cả' ? 'Tất cả phường' : ward}
                      </AppText>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>

          <ScrollView style={{ maxHeight: 360 }} keyboardShouldPersistTaps="handled">
            {filteredCinemas.length === 0 ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <AppText style={commonStyles.mutedText}>Không tìm thấy chi nhánh phù hợp.</AppText>
              </View>
            ) : (
              filteredCinemas.map((cinema, index) => {
                const isSelected = cinema.id === selectedCinemaId;
                const isLast = index === filteredCinemas.length - 1;
                const fullAddress = [cinema.address, cinema.ward, cinema.city]
                  .filter(Boolean)
                  .join(', ');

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
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <AppText
                          style={{
                            flex: 1,
                            fontFamily: isSelected ? 'BeVietnamSemi' : 'BeVietnam',
                            color: isSelected ? colors.amber : colors.text,
                          }}
                        >
                          {cinema.name}
                        </AppText>
                        <AppText style={styles.cityBadge}>{cinema.city}</AppText>
                      </View>
                      <AppText style={[commonStyles.mutedText, { marginTop: 3 }]}>
                        {fullAddress}
                      </AppText>
                    </View>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#00000090',
    paddingHorizontal: 16,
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
  filterSection: {
    padding: 12,
    gap: 10,
    borderBottomWidth: 1,
    borderColor: '#232934',
    backgroundColor: '#10141c',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    minHeight: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2b3240',
    backgroundColor: '#171c26',
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontFamily: 'BeVietnam',
    fontSize: 12,
    paddingVertical: 6,
  },
  chipRow: {
    gap: 7,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#2f3745',
    backgroundColor: '#171c26',
  },
  chipActive: {
    borderColor: colors.amber,
    backgroundColor: '#35291b',
  },
  chipText: {
    fontSize: 11,
    color: colors.muted,
  },
  chipTextActive: {
    color: colors.amber,
    fontFamily: 'BeVietnamSemi',
  },
  subChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#28303d',
    backgroundColor: '#141922',
  },
  subChipActive: {
    borderColor: '#b98944',
    backgroundColor: '#282117',
  },
  subChipText: {
    fontSize: 10.5,
    color: colors.muted,
  },
  subChipTextActive: {
    color: colors.amber,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderColor: '#232934',
  },
  itemRowActive: {
    backgroundColor: '#262018',
  },
  cityBadge: {
    fontSize: 10,
    color: colors.muted,
    backgroundColor: '#1e2532',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
});
