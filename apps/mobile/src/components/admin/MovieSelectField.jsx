import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { commonStyles } from '../../theme/colors';
import { useFetch } from '../../hooks/useFetch';
import { AppText } from '../common/AppText';
import { AppIcon } from '../common/AppIcon';
import { BottomSheet } from '../common/BottomSheet';
import { MenuItem } from '../common/MenuItem';
import { FormInput, adminFormStyles } from './AdminFormScreen';

const STATUS_LABELS = {
  SHOWING: 'Đang chiếu',
  UPCOMING: 'Sắp chiếu',
  HIDDEN: 'Đang ẩn',
};

// Ô tìm và chọn phim khi tạo lịch chiếu mới
export function MovieSelectField({ selectedMovie, onSelectMovie }) {
  const [open, setOpen] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const movies = useFetch('/admin/movies?q=' + encodeURIComponent(searchKeyword), []);

  return (
    <View style={{ marginBottom: 15 }}>
      <AppText style={adminFormStyles.label}>Phim</AppText>
      <Pressable onPress={() => setOpen(true)} style={[adminFormStyles.input, commonStyles.row]}>
        <AppText style={{ flex: 1 }}>
          {selectedMovie ? selectedMovie.title : 'Chọn phim'}
        </AppText>
        <AppIcon name="down" size={15} />
      </Pressable>

      <BottomSheet title="Chọn phim" visible={open} onClose={() => setOpen(false)}>
        <FormInput
          label="Tìm phim"
          value={searchKeyword}
          onChangeText={setSearchKeyword}
          placeholder="Nhập tên phim..."
        />
        <View style={commonStyles.menuList}>
          {(movies.data || []).map((movie, index) => (
            <MenuItem
              key={movie.id}
              icon="film"
              title={movie.title}
              subtitle={`${movie.durationMinutes} phút · ${STATUS_LABELS[movie.status] || movie.status}`}
              last={index === (movies.data || []).length - 1}
              onPress={() => {
                onSelectMovie(movie);
                setOpen(false);
              }}
            />
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}
