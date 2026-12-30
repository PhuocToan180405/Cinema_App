import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { movieSchema } from '@cinema/contracts/catalog';
import { useAuth } from '../../src/context/AuthContext';
import { useFetch } from '../../src/hooks/useFetch';
import { commonStyles } from '../../src/theme/colors';
import { AppText } from '../../src/components/common/AppText';
import { AppButton } from '../../src/components/common/AppButton';
import { LoadingView, MessageBox } from '../../src/components/common/ScreenLayout';
import { MoviePoster } from '../../src/components/movie/MoviePoster';
import {
  AdminFormScreen,
  FormInput,
  FormRow,
  useFormSubmit,
} from '../../src/components/admin/AdminFormScreen';
import { SelectField } from '../../src/components/admin/SelectField';

const MOVIE_GENRES = [
  'Hành động',
  'Hành động · Phiêu lưu',
  'Hành động · Hài',
  'Khoa học viễn tưởng',
  'Khoa học viễn tưởng · Phiêu lưu',
  'Hoạt hình · Gia đình',
  'Hoạt hình · Hành động',
  'Kinh dị · Giật gân',
  'Tâm lý · Bí ẩn',
  'Chính kịch · Tiểu sử',
  'Tình cảm · Lãng mạn',
  'Hài hước',
  'Phiêu lưu',
  'Tài liệu',
];

// Biểu mẫu nhập thông tin phim, tải poster và lưu lên hệ thống
function MovieEditor({ existingMovie }) {
  const { api } = useAuth();
  const router = useRouter();
  const formSubmit = useFormSubmit();

  const [title, setTitle] = useState(existingMovie?.title || '');
  const [durationMinutes, setDurationMinutes] = useState(
    String(existingMovie?.durationMinutes || 120),
  );
  const [ageRating, setAgeRating] = useState(existingMovie?.ageRating || 'P');
  const [genre, setGenre] = useState(existingMovie?.genre || 'Hành động');

  const genreOptions = useMemo(() => {
    const list = genre && !MOVIE_GENRES.includes(genre) ? [genre, ...MOVIE_GENRES] : MOVIE_GENRES;
    return list.map((item) => ({ value: item, label: item }));
  }, [genre]);
  const [director, setDirector] = useState(existingMovie?.director || '');
  const [cast, setCast] = useState(existingMovie?.cast || '');
  const [description, setDescription] = useState(existingMovie?.description || '');
  const [posterPath, setPosterPath] = useState(existingMovie?.posterPath || '');
  const [trailerUrl, setTrailerUrl] = useState(existingMovie?.trailerUrl || '');
  const [status, setStatus] = useState(existingMovie?.status || 'SHOWING');
  const [tagline, setTagline] = useState(existingMovie?.tagline || '');
  const [displayOrder, setDisplayOrder] = useState(String(existingMovie?.displayOrder ?? 100));
  const [uploading, setUploading] = useState(false);

  // Chọn ảnh poster từ thư viện máy và tải lên server/Cloudinary
  async function handlePickPoster() {
    if (uploading) return;
    setUploading(true);
    formSubmit.setError('');
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        base64: true,
        quality: 0.9,
      });
      if (picked.canceled || !picked.assets?.[0]?.base64) return;

      const uploaded = await api('/admin/posters', {
        method: 'POST',
        body: { base64: picked.assets[0].base64 },
      });
      setPosterPath(uploaded.posterPath);
    } catch (err) {
      formSubmit.setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  // Kiểm tra dữ liệu và gửi yêu cầu thêm mới hoặc cập nhật phim
  function handleSave() {
    formSubmit.submit({
      path: existingMovie ? '/admin/movies/' + existingMovie.id : '/admin/movies',
      method: existingMovie ? 'PATCH' : 'POST',
      schema: movieSchema,
      body: {
        title,
        durationMinutes: Number(durationMinutes),
        ageRating,
        genre,
        director,
        cast,
        description,
        posterPath,
        trailerUrl: trailerUrl.trim() || null,
        status,
        tagline,
        displayOrder: Number(displayOrder),
      },
      onSuccess: () => router.replace('/(admin)/(tabs)/movies'),
    });
  }

  return (
    <>
      <FormInput
        label="Tên phim"
        value={title}
        onChangeText={setTitle}
        placeholder="Nhập tên phim"
      />

      <FormRow>
        <FormInput
          style={{ flex: 1 }}
          label="Thời lượng (phút)"
          keyboardType="number-pad"
          value={durationMinutes}
          onChangeText={setDurationMinutes}
        />
        <SelectField
          style={{ flex: 1 }}
          label="Độ tuổi"
          value={ageRating}
          onChange={setAgeRating}
          options={['P', 'K', 'T13', 'T16', 'T18'].map((item) => ({ value: item, label: item }))}
        />
      </FormRow>

      <SelectField
        label="Thể loại"
        value={genre}
        options={genreOptions}
        searchable
        onChange={setGenre}
      />
      <FormInput
        label="Đạo diễn"
        value={director}
        onChangeText={setDirector}
        placeholder="VD: Nguyễn Quang Dũng"
      />
      <FormInput
        label="Diễn viên"
        value={cast}
        onChangeText={setCast}
        placeholder="VD: Tuấn Trần, Phương Anh Đào, ..."
      />
      <FormInput
        label="Mô tả nội dung"
        multiline
        value={description}
        onChangeText={setDescription}
      />

      <AppText style={commonStyles.label}>Poster phim</AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 15 }}>
        {Boolean(posterPath) && (
          <MoviePoster
            movie={{ posterPath }}
            variant="admin"
            style={{ width: 64, height: 96, borderRadius: 5 }}
          />
        )}
        <View style={{ flex: 1, gap: 6 }}>
          <AppButton
            secondary
            title="Chọn ảnh từ máy"
            icon="plus"
            loading={uploading}
            onPress={handlePickPoster}
          />
          <AppText style={commonStyles.mutedText}>Ảnh JPG/PNG, tối đa 5 MB.</AppText>
        </View>
      </View>

      <FormInput
        label="Link YouTube Trailer (không bắt buộc)"
        value={trailerUrl}
        onChangeText={setTrailerUrl}
        autoCapitalize="none"
        placeholder="https://www.youtube.com/watch?v=..."
      />

      <SelectField
        label="Trạng thái"
        value={status}
        onChange={setStatus}
        options={[
          { value: 'SHOWING', label: 'Đang chiếu' },
          { value: 'UPCOMING', label: 'Sắp chiếu' },
          { value: 'HIDDEN', label: 'Đang ẩn' },
        ]}
      />

      <FormInput label="Khẩu hiệu ngắn (tagline)" value={tagline} onChangeText={setTagline} />
      <FormInput
        label="Thứ tự hiển thị"
        keyboardType="number-pad"
        value={displayOrder}
        onChangeText={setDisplayOrder}
      />

      {Boolean(formSubmit.error) && (
        <View style={{ marginBottom: 14 }}>
          <MessageBox error>{formSubmit.error}</MessageBox>
        </View>
      )}

      <AppButton
        title="Lưu phim"
        icon="check"
        loading={formSubmit.submitting}
        disabled={uploading}
        onPress={handleSave}
      />
    </>
  );
}

// Màn hình tải dữ liệu phim (nếu sửa) và hiển thị biểu mẫu quản lý phim
export default function MovieFormScreen() {
  const { id } = useLocalSearchParams();
  const movieQuery = useFetch(id ? '/admin/movies/' + id : null);

  return (
    <AdminFormScreen
      backHref="/(admin)/(tabs)/movies"
      title={id ? 'Chỉnh sửa phim' : 'Thêm phim mới'}
      subtitle="Thông tin phim hiển thị trên ứng dụng"
    >
      {movieQuery.loading ? (
        <LoadingView />
      ) : movieQuery.error ? (
        <MessageBox error>{movieQuery.error}</MessageBox>
      ) : (
        (!id || movieQuery.data) && (
          <MovieEditor key={id || 'new'} existingMovie={movieQuery.data} />
        )
      )}
    </AdminFormScreen>
  );
}
