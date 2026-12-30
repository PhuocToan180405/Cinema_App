import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { cinemaSchema } from '@cinema/contracts/catalog';
import { useFetch } from '../../src/hooks/useFetch';
import { commonStyles } from '../../src/theme/colors';
import { ALL_VIETNAM_CITIES, getWardsByCity } from '../../src/constants/vietnamLocations';
import { AppText } from '../../src/components/common/AppText';
import { AppButton } from '../../src/components/common/AppButton';
import { LoadingView, MessageBox } from '../../src/components/common/ScreenLayout';
import { MenuItem } from '../../src/components/common/MenuItem';
import {
  AdminFormScreen,
  FormInput,
  SwitchField,
  useFormSubmit,
} from '../../src/components/admin/AdminFormScreen';
import { SelectField } from '../../src/components/admin/SelectField';

// Biểu mẫu nhập và lưu thông tin chi nhánh rạp chiếu
function CinemaEditor({ existingCinema }) {
  const router = useRouter();
  const formSubmit = useFormSubmit();

  const [name, setName] = useState(existingCinema?.name || '');
  const [city, setCity] = useState(existingCinema?.city || '');
  const [ward, setWard] = useState(existingCinema?.ward || '');
  const [address, setAddress] = useState(existingCinema?.address || '');
  const [isActive, setIsActive] = useState(existingCinema ? existingCinema.isActive : true);

  const cityOptions = useMemo(() => {
    const list =
      city && !ALL_VIETNAM_CITIES.includes(city)
        ? [city, ...ALL_VIETNAM_CITIES]
        : ALL_VIETNAM_CITIES;
    return list.map((item) => ({ value: item, label: item }));
  }, [city]);

  const wardOptions = useMemo(() => {
    const baseWards = getWardsByCity(city);
    const list = ward && !baseWards.includes(ward) ? [ward, ...baseWards] : baseWards;
    return list.map((item) => ({ value: item, label: item }));
  }, [city, ward]);

  // Đổi tỉnh/thành và tự chọn phường/xã đầu tiên tương ứng
  function handleCityChange(nextCity) {
    setCity(nextCity);
    const nextWards = getWardsByCity(nextCity);
    setWard(nextWards[0] || '');
  }

  // Gửi dữ liệu tạo mới hoặc cập nhật chi nhánh rạp lên server
  function handleSave() {
    formSubmit.submit({
      path: existingCinema ? '/admin/cinemas/' + existingCinema.id : '/admin/cinemas',
      method: existingCinema ? 'PATCH' : 'POST',
      schema: cinemaSchema,
      body: { name, address, ward, city, isActive },
      onSuccess: () => router.replace('/(admin)/cinemas'),
    });
  }

  return (
    <>
      <FormInput
        label="Tên chi nhánh"
        value={name}
        onChangeText={setName}
        placeholder="VD: Cinema Vincom Đà Nẵng"
      />

      <SelectField
        label="Tỉnh / Thành phố"
        value={city}
        placeholder="Chọn Tỉnh / Thành phố"
        options={cityOptions}
        searchable
        onChange={handleCityChange}
      />

      <SelectField
        label="Phường / Xã"
        value={ward}
        disabled={!city}
        placeholder={city ? 'Chọn Phường / Xã' : 'Chọn Tỉnh / Thành phố trước'}
        options={wardOptions}
        searchable
        onChange={setWard}
      />

      <FormInput
        label="Số nhà, tên đường"
        value={address}
        onChangeText={setAddress}
        placeholder="VD: 910A Ngô Quyền"
      />

      <SwitchField label="Chi nhánh đang hoạt động" value={isActive} onChange={setIsActive} />

      {Boolean(formSubmit.error) && <MessageBox error>{formSubmit.error}</MessageBox>}

      <AppButton
        title="Lưu chi nhánh"
        icon="check"
        loading={formSubmit.submitting}
        style={{ marginTop: 12 }}
        onPress={handleSave}
      />
    </>
  );
}

// Màn hình thêm hoặc chỉnh sửa rạp và xem danh sách phòng chiếu trực thuộc
export default function CinemaFormScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const cinemaQuery = useFetch(id ? '/admin/cinemas/' + id : null);
  const roomsQuery = useFetch(id ? '/admin/cinemas/' + id + '/auditoriums' : null, []);
  const rooms = roomsQuery.data || [];

  return (
    <AdminFormScreen
      backHref="/(admin)/cinemas"
      title={id ? 'Quản lý chi nhánh' : 'Thêm chi nhánh'}
      subtitle={cinemaQuery.data?.name}
    >
      {cinemaQuery.loading ? (
        <LoadingView />
      ) : cinemaQuery.error ? (
        <MessageBox error>{cinemaQuery.error}</MessageBox>
      ) : (
        (!id || cinemaQuery.data) && (
          <CinemaEditor key={id || 'new'} existingCinema={cinemaQuery.data} />
        )
      )}

      {Boolean(id) && (
        <View style={{ gap: 13, marginTop: 22 }}>
          <AppText style={commonStyles.heading}>Danh sách phòng chiếu</AppText>

          {roomsQuery.loading ? (
            <LoadingView />
          ) : (
            <View style={commonStyles.menuList}>
              {rooms.map((room, index) => (
                <MenuItem
                  key={room.id}
                  icon="building"
                  title={room.name}
                  subtitle={`${room.rowCount} hàng × ${room.columnCount} ghế${room.hasCoupleRow ? ' · Có ghế đôi' : ''} · ${room.isActive ? 'Hoạt động' : 'Tạm đóng'}`}
                  last={index === rooms.length - 1}
                  onPress={() =>
                    router.push({
                      pathname: '/(admin)/room-form',
                      params: { id: room.id, cinemaId: id },
                    })
                  }
                />
              ))}
              {rooms.length === 0 && <MessageBox>Rạp chưa có phòng chiếu nào.</MessageBox>}
            </View>
          )}

          <AppButton
            secondary
            title="Thêm phòng chiếu"
            icon="plus"
            onPress={() =>
              router.push({ pathname: '/(admin)/room-form', params: { cinemaId: id } })
            }
          />
        </View>
      )}
    </AdminFormScreen>
  );
}
