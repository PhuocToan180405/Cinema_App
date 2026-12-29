import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { showtimeSchema } from '@cinema/contracts/catalog';
import { useFetch } from '../../src/hooks/useFetch';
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

function ScheduleEditor({ existingShowtime, params }) {
  const router = useRouter();
  const formSubmit = useFormSubmit();
  const cinemasQuery = useFetch('/admin/cinemas', []);
  const moviesQuery = useFetch('/admin/movies', []);

  const cinemas = useMemo(() => cinemasQuery.data || [], [cinemasQuery.data]);
  const movies = useMemo(() => moviesQuery.data || [], [moviesQuery.data]);
  const initialCinemaId = existingShowtime?.cinemaId || params.cinemaId || '';

  const [selectedCity, setSelectedCity] = useState(null);
  const [selectedWard, setSelectedWard] = useState('ALL');
  const [cinemaId, setCinemaId] = useState(initialCinemaId);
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

  // Tự nhận diện Tỉnh/Thành phố từ chi nhánh truyền vào (chỉ hiển thị nơi có chi nhánh)
  const initialCinemaObj = useMemo(
    () => cinemas.find((c) => c.id === initialCinemaId) || null,
    [cinemas, initialCinemaId],
  );

  const availableCities = useMemo(
    () =>
      [...new Set(cinemas.map((c) => c.city).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'vi'),
      ),
    [cinemas],
  );
  const activeCity =
    selectedCity !== null ? selectedCity : initialCinemaObj?.city || availableCities[0] || '';

  const availableWards = useMemo(() => {
    const cityCinemas = cinemas.filter((c) => !activeCity || c.city === activeCity);
    return [...new Set(cityCinemas.map((c) => c.ward).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, 'vi'),
    );
  }, [cinemas, activeCity]);
  const activeWard =
    selectedWard !== 'ALL' && availableWards.includes(selectedWard) ? selectedWard : 'ALL';

  const filteredCinemas = useMemo(
    () =>
      cinemas.filter((c) => {
        if (activeCity && c.city !== activeCity) return false;
        if (activeWard !== 'ALL' && c.ward !== activeWard) return false;
        return true;
      }),
    [cinemas, activeCity, activeWard],
  );

  const activeCinemaId = filteredCinemas.some((c) => c.id === cinemaId)
    ? cinemaId
    : filteredCinemas[0]?.id || '';

  const roomsQuery = useFetch(
    activeCinemaId ? '/admin/cinemas/' + activeCinemaId + '/auditoriums' : null,
    [],
  );
  const rooms = roomsQuery.data || [];
  const selectedRoom = rooms.find((item) => item.id === roomId) || null;
  const goBackToSchedule = () => router.replace('/(admin)/(tabs)/dashboard');

  function handleCityChange(nextCity) {
    setSelectedCity(nextCity);
    setSelectedWard('ALL');
    setCinemaId('');
    setRoomId('');
  }

  function handleWardChange(nextWard) {
    setSelectedWard(nextWard);
    setCinemaId('');
    setRoomId('');
  }

  function handleCinemaChange(nextCinemaId) {
    setCinemaId(nextCinemaId);
    setRoomId('');
  }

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

  function handleStatusChange() {
    if (!existingShowtime || !pendingStatusAction) return;
    formSubmit.submit({
      path: '/admin/showtimes/' + existingShowtime.id,
      method: 'PATCH',
      body: { status: pendingStatusAction },
      onSuccess: goBackToSchedule,
    });
  }

  return (
    <>
      <SelectField
        label="Phim"
        value={movieId}
        placeholder="Chọn phim"
        searchable
        options={movies.map((m) => ({
          value: m.id,
          label: m.title,
          subtitle: `${m.durationMinutes} phút · ${MOVIE_STATUS_LABELS[m.status] || m.status}`,
        }))}
        onChange={setMovieId}
      />

      <FormRow>
        <SelectField
          style={{ flex: 1 }}
          label="Tỉnh / Thành phố"
          value={activeCity}
          options={availableCities.map((city) => ({ value: city, label: city }))}
          onChange={handleCityChange}
        />
        <SelectField
          style={{ flex: 1 }}
          label="Phường / Xã"
          value={activeWard}
          options={[
            { value: 'ALL', label: 'Tất cả phường' },
            ...availableWards.map((ward) => ({ value: ward, label: ward })),
          ]}
          onChange={handleWardChange}
        />
      </FormRow>

      <SelectField
        label="Chi nhánh"
        value={activeCinemaId}
        options={filteredCinemas.map((item) => ({
          value: item.id,
          label: item.name,
          subtitle: [item.address, item.ward, item.city].filter(Boolean).join(', '),
        }))}
        onChange={handleCinemaChange}
      />

      <SelectField
        label="Phòng chiếu"
        value={roomId}
        options={rooms.map((item) => ({
          value: item.id,
          label: item.name + (item.hasCoupleRow ? ' (Có ghế đôi)' : ''),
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
            (item) => ({ value: item, label: item }),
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
          <MessageBox>
            {pendingStatusAction === 'CANCELLED'
              ? 'Suất chiếu sẽ bị hủy và các ghế sẽ được mở lại.'
              : pendingStatusAction === 'STOPPED'
                ? 'Tạm ngừng bán vé cho suất chiếu này?'
                : 'Mở bán lại suất chiếu này?'}
          </MessageBox>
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
