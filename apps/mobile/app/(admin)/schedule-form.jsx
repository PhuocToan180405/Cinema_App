import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { showtimeSchema } from '@cinema/contracts/catalog';
import { useFetch } from '../../src/hooks/useFetch';
import { useCinemaFilter } from '../../src/hooks/useCinemaFilter';
import { commonStyles } from '../../src/theme/colors';
import { formatTime, getDayKey } from '../../src/utils/format';
import { AppText } from '../../src/components/common/AppText';
import { AppButton } from '../../src/components/common/AppButton';
import { LoadingView, MessageBox } from '../../src/components/common/ScreenLayout';
import { BottomSheet } from '../../src/components/common/BottomSheet';
import {
  AdminFormScreen,
  FormInput,
  FormRow,
  useFormSubmit,
} from '../../src/components/admin/AdminFormScreen';
import { SelectField } from '../../src/components/admin/SelectField';
import { DateTimeField } from '../../src/components/admin/DateTimeField';

const MOVIE_STATUS_LABELS = {
  SHOWING: 'Đang chiếu',
  UPCOMING: 'Sắp chiếu',
  HIDDEN: 'Đang ẩn',
};

// Biểu mẫu tạo hoặc chỉnh sửa suất chiếu (rạp, phòng, phim, giờ, giá vé)
function ScheduleEditor({ existingShowtime, params }) {
  const router = useRouter();
  const formSubmit = useFormSubmit();
  const cinemasQuery = useFetch('/admin/cinemas', []);
  const moviesQuery = useFetch('/admin/movies', []);

  const cinemas = useMemo(() => cinemasQuery.data || [], [cinemasQuery.data]);
  const movies = useMemo(() => moviesQuery.data || [], [moviesQuery.data]);
  const initialCinemaId =
    existingShowtime?.cinemaId || (params.cinemaId ? Number(params.cinemaId) : '');

  const locationFilter = useCinemaFilter(cinemas, {
    allowAll: false,
    initialCinemaId,
    includeAddressInSubtitle: true,
  });

  const [movieId, setMovieId] = useState(existingShowtime?.movieId || '');
  const [roomId, setRoomId] = useState(existingShowtime?.auditoriumId || '');
  const [date, setDate] = useState(
    existingShowtime ? getDayKey(existingShowtime.startsAt) : params.date || getDayKey(new Date()),
  );
  const [time, setTime] = useState(
    existingShowtime ? formatTime(existingShowtime.startsAt) : '19:30',
  );
  const [format, setFormat] = useState(existingShowtime?.format || '2D · Phụ đề');
  const [price, setPrice] = useState(String(existingShowtime?.price || 95000));
  const [couplePrice, setCouplePrice] = useState(String(existingShowtime?.couplePrice || 200000));
  const [pendingStatusAction, setPendingStatusAction] = useState('');

  const roomsQuery = useFetch(
    locationFilter.activeCinemaId
      ? '/admin/cinemas/' + locationFilter.activeCinemaId + '/auditoriums'
      : null,
    [],
  );
  const rooms = roomsQuery.data || [];
  const selectedRoom = rooms.find((room) => room.id === roomId) || null;

  // Quay về trang danh sách lịch chiếu sau khi lưu
  function goBackToSchedule() {
    router.replace('/(admin)/(tabs)/dashboard');
  }

  // Đổi tỉnh/thành và xóa phòng chiếu đang chọn
  function handleCityChange(nextCity) {
    locationFilter.handleCityChange(nextCity);
    setRoomId('');
  }

  // Đổi phường/xã và xóa phòng chiếu đang chọn
  function handleWardChange(nextWard) {
    locationFilter.handleWardChange(nextWard);
    setRoomId('');
  }

  // Đổi chi nhánh rạp và xóa phòng chiếu đang chọn
  function handleCinemaChange(nextCinemaId) {
    locationFilter.handleCinemaChange(nextCinemaId);
    setRoomId('');
  }

  // Kiểm tra dữ liệu và lưu suất chiếu mới hoặc cập nhật suất chiếu
  function handleSave() {
    formSubmit.submit({
      path: existingShowtime ? '/admin/showtimes/' + existingShowtime.id : '/admin/showtimes',
      method: existingShowtime ? 'PATCH' : 'POST',
      schema: showtimeSchema,
      body: {
        movieId,
        auditoriumId: roomId,
        startsAt: `${date}T${time}:00+07:00`,
        format,
        price: Number(price),
        couplePrice: Number(couplePrice) || Number(price) * 2,
        status: existingShowtime?.status || 'ON_SALE',
      },
      onSuccess: goBackToSchedule,
    });
  }

  // Cập nhật trạng thái suất chiếu (tạm dừng, mở bán lại hoặc hủy suất)
  function handleStatusChange() {
    if (!existingShowtime || !pendingStatusAction) return;
    formSubmit.submit({
      path: '/admin/showtimes/' + existingShowtime.id,
      method: 'PATCH',
      body: { status: pendingStatusAction },
      onSuccess: goBackToSchedule,
    });
  }

  let statusConfirmMessage = 'Mở bán lại suất chiếu này?';
  if (pendingStatusAction === 'CANCELLED') {
    statusConfirmMessage = 'Suất chiếu sẽ bị hủy và các ghế sẽ được mở lại.';
  } else if (pendingStatusAction === 'STOPPED') {
    statusConfirmMessage = 'Tạm ngừng bán vé cho suất chiếu này?';
  }

  return (
    <>
      <SelectField
        label="Phim"
        value={movieId}
        placeholder="Chọn phim"
        searchable
        options={movies.map((movie) => ({
          value: movie.id,
          label: movie.title,
          subtitle: `${movie.durationMinutes} phút · ${MOVIE_STATUS_LABELS[movie.status] || movie.status}`,
        }))}
        onChange={setMovieId}
      />

      <FormRow>
        <SelectField
          style={{ flex: 1 }}
          label="Tỉnh / Thành phố"
          value={locationFilter.activeCity}
          options={locationFilter.cityOptions}
          onChange={handleCityChange}
        />
        <SelectField
          style={{ flex: 1 }}
          label="Phường / Xã"
          value={locationFilter.activeWard}
          options={locationFilter.wardOptions}
          onChange={handleWardChange}
        />
      </FormRow>

      <SelectField
        label="Chi nhánh"
        value={locationFilter.activeCinemaId}
        options={locationFilter.cinemaOptions}
        onChange={handleCinemaChange}
      />

      <SelectField
        label="Phòng chiếu"
        value={roomId}
        options={rooms.map((room) => ({
          value: room.id,
          label: room.name + (room.hasCoupleRow ? ' (Có ghế đôi)' : ''),
        }))}
        onChange={setRoomId}
      />

      <FormRow>
        <DateTimeField
          style={{ flex: 1 }}
          mode="date"
          label="Ngày chiếu"
          value={date}
          onChange={setDate}
        />
        <DateTimeField
          style={{ flex: 1 }}
          mode="time"
          label="Giờ bắt đầu"
          value={time}
          onChange={setTime}
        />
      </FormRow>

      <FormRow>
        <SelectField
          style={{ flex: 1 }}
          label="Định dạng"
          value={format}
          options={['2D · Phụ đề', '2D · Lồng tiếng', '3D · Phụ đề', '3D · Lồng tiếng'].map(
            (formatOption) => ({ value: formatOption, label: formatOption }),
          )}
          onChange={setFormat}
        />
        <FormInput
          style={{ flex: 1 }}
          label="Giá ghế thường (VNĐ)"
          keyboardType="number-pad"
          value={price}
          onChangeText={setPrice}
        />
      </FormRow>

      {selectedRoom?.hasCoupleRow && (
        <FormInput
          label="Giá ghế đôi hàng cuối (VNĐ)"
          keyboardType="number-pad"
          value={couplePrice}
          onChangeText={setCouplePrice}
        />
      )}

      {existingShowtime && (
        <AppText style={[commonStyles.mutedText, { marginBottom: 12 }]}>
          Đã bán {existingShowtime.soldCount}/{existingShowtime.seatCount} ghế.
        </AppText>
      )}

      {Boolean(formSubmit.error) && (
        <View style={{ marginBottom: 12 }}>
          <MessageBox error>{formSubmit.error}</MessageBox>
        </View>
      )}

      <AppButton
        title={existingShowtime ? 'Lưu thay đổi' : 'Tạo suất chiếu'}
        icon="check"
        loading={formSubmit.submitting}
        onPress={handleSave}
      />

      {existingShowtime && existingShowtime.status !== 'CANCELLED' && (
        <>
          <AppButton
            secondary
            style={{ marginTop: 12 }}
            title={existingShowtime.status === 'ON_SALE' ? 'Ngừng bán suất' : 'Mở bán lại'}
            onPress={() =>
              setPendingStatusAction(existingShowtime.status === 'ON_SALE' ? 'STOPPED' : 'ON_SALE')
            }
          />
          <AppButton
            secondary
            style={{ marginTop: 12 }}
            title="Hủy suất chiếu"
            onPress={() => setPendingStatusAction('CANCELLED')}
          />
        </>
      )}

      <BottomSheet
        title="Xác nhận đổi trạng thái suất chiếu"
        visible={Boolean(pendingStatusAction)}
        onClose={() => setPendingStatusAction('')}
      >
        <View style={{ gap: 14 }}>
          <MessageBox>{statusConfirmMessage}</MessageBox>
          <AppButton
            title="Xác nhận"
            loading={formSubmit.submitting}
            onPress={handleStatusChange}
          />
        </View>
      </BottomSheet>
    </>
  );
}

// Màn hình tải thông tin suất chiếu (nếu sửa) và mở biểu mẫu lịch chiếu
export default function ScheduleFormScreen() {
  const params = useLocalSearchParams();
  const showtimeQuery = useFetch(params.id ? '/admin/showtimes/' + params.id : null);

  return (
    <AdminFormScreen
      backHref="/(admin)/(tabs)/dashboard"
      title={params.id ? 'Chỉnh sửa suất chiếu' : 'Tạo suất chiếu'}
      subtitle="Lịch chiếu theo giờ Việt Nam"
    >
      {showtimeQuery.loading ? (
        <LoadingView />
      ) : showtimeQuery.error ? (
        <MessageBox error>{showtimeQuery.error}</MessageBox>
      ) : (
        (!params.id || showtimeQuery.data) && (
          <ScheduleEditor
            key={params.id || 'new'}
            existingShowtime={showtimeQuery.data}
            params={params}
          />
        )
      )}
    </AdminFormScreen>
  );
}
