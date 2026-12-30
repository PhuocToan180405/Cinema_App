import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFetch } from '../../../src/hooks/useFetch';
import { colors, commonStyles } from '../../../src/theme/colors';
import { AppText } from '../../../src/components/common/AppText';
import { AppButton } from '../../../src/components/common/AppButton';
import {
  Content,
  Header,
  LoadingView,
  MessageBox,
  Screen,
} from '../../../src/components/common/ScreenLayout';
import { BottomSheet } from '../../../src/components/common/BottomSheet';
import { IconButton } from '../../../src/components/common/IconButton';
import { MoviePoster } from '../../../src/components/movie/MoviePoster';
import { FormInput, useFormSubmit } from '../../../src/components/admin/AdminFormScreen';

const STATUS_LABELS = {
  SHOWING: 'Đang chiếu',
  UPCOMING: 'Sắp chiếu',
  HIDDEN: 'Đang ẩn',
};

// Màn hình quản lý danh sách phim (tìm kiếm, thêm, sửa, ẩn/hiện)
export default function AdminMoviesScreen() {
  const router = useRouter();
  const [searchText, setSearchText] = useState('');
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [targetMovie, setTargetMovie] = useState(null);

  const moviesQuery = useFetch('/admin/movies?q=' + encodeURIComponent(searchText), []);
  const movies = moviesQuery.data || [];
  const formSubmit = useFormSubmit();

  // Chuyển đổi trạng thái ẩn hoặc đang chiếu cho phim đang chọn
  function handleToggleVisibility() {
    if (!targetMovie) return;
    const nextStatus = targetMovie.status === 'HIDDEN' ? 'SHOWING' : 'HIDDEN';

    formSubmit.submit({
      path: '/admin/movies/' + targetMovie.id,
      method: 'PATCH',
      body: { status: nextStatus },
      onSuccess: () => {
        setTargetMovie(null);
        moviesQuery.reload();
      },
    });
  }

  return (
    <Screen>
      <Header
        title="Quản lý phim"
        subtitle={`${movies.length} phim trong danh mục`}
        right={
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <IconButton name="search" onPress={() => setShowSearchModal(true)} />
            <IconButton outlined name="plus" onPress={() => router.push('/(admin)/movie-form')} />
          </View>
        }
      />

      <Content>
        {moviesQuery.loading && movies.length === 0 ? (
          <LoadingView />
        ) : moviesQuery.error ? (
          <MessageBox error>{moviesQuery.error}</MessageBox>
        ) : movies.length === 0 ? (
          <MessageBox>Chưa có phim nào.</MessageBox>
        ) : (
          movies.map((movie) => (
            <View
              key={movie.id}
              style={{
                padding: 14,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 11,
                backgroundColor: colors.surface,
              }}
            >
              <View style={{ flexDirection: 'row', gap: 11, alignItems: 'center' }}>
                <MoviePoster
                  movie={movie}
                  variant="admin"
                  style={{ width: 43, height: 61, borderRadius: 5 }}
                />
                <View style={{ flex: 1 }}>
                  <AppText style={{ fontFamily: 'BeVietnamSemi' }}>{movie.title}</AppText>
                  <AppText style={[commonStyles.mutedText, { marginTop: 4 }]}>
                    {movie.ageRating} · {movie.durationMinutes} phút{'\n'}
                    {movie.genre}
                  </AppText>
                </View>
                <AppText
                  style={{
                    fontSize: 10,
                    color: movie.status === 'SHOWING' ? colors.success : colors.amber,
                    backgroundColor: movie.status === 'SHOWING' ? '#4fd1a513' : '#f4b86015',
                    padding: 5,
                    borderRadius: 5,
                  }}
                >
                  {STATUS_LABELS[movie.status] || movie.status}
                </AppText>
              </View>

              <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                <AppButton
                  secondary
                  title="Chỉnh sửa"
                  icon="edit"
                  style={{ flex: 1 }}
                  onPress={() =>
                    router.push({ pathname: '/(admin)/movie-form', params: { id: movie.id } })
                  }
                />
                <AppButton
                  secondary
                  title={movie.status === 'HIDDEN' ? 'Hiện phim' : 'Ẩn phim'}
                  style={{ flex: 1 }}
                  onPress={() => {
                    formSubmit.setError('');
                    setTargetMovie(movie);
                  }}
                />
              </View>
            </View>
          ))
        )}
      </Content>

      <BottomSheet
        title="Tìm phim"
        visible={showSearchModal}
        onClose={() => setShowSearchModal(false)}
      >
        <FormInput label="Tên phim hoặc thể loại" value={searchText} onChangeText={setSearchText} />
        <AppButton title="Xem kết quả" onPress={() => setShowSearchModal(false)} />
      </BottomSheet>

      <BottomSheet
        title={targetMovie?.status === 'HIDDEN' ? 'Hiện phim' : 'Ẩn phim'}
        visible={Boolean(targetMovie)}
        onClose={() => setTargetMovie(null)}
      >
        <View style={{ gap: 13 }}>
          <MessageBox>
            {targetMovie?.title}:{' '}
            {targetMovie?.status === 'HIDDEN'
              ? 'Phim sẽ hiển thị lại ở mục Đang chiếu.'
              : 'Phim sẽ bị ẩn khỏi màn hình khách hàng.'}
          </MessageBox>
          {Boolean(formSubmit.error) && <MessageBox error>{formSubmit.error}</MessageBox>}
          <AppButton
            title="Xác nhận"
            loading={formSubmit.submitting}
            onPress={handleToggleVisibility}
          />
        </View>
      </BottomSheet>
    </Screen>
  );
}
