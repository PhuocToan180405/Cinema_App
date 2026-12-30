import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { apiRequest } from '../services/api';

const AuthContext = createContext(null);
const TOKEN_STORAGE_KEY = 'cinema_access_token';

// Lưu token đơn giản (trên điện thoại dùng SecureStore, trên web dùng localStorage)
async function getSavedToken() {
  if (Platform.OS === 'web') {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_STORAGE_KEY) : null;
  }
  return SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
}

// Lưu access token vào bộ nhớ cục bộ (localStorage trên web, SecureStore trên điện thoại)
async function saveToken(token) {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
    return;
  }
  await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token);
}

// Xóa access token khỏi bộ nhớ cục bộ khi đăng xuất hoặc hết phiên
async function removeSavedToken() {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
}

// Provider quản lý trạng thái đăng nhập, token và các hàm xác thực toàn ứng dụng
export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const [notice, setNotice] = useState('');

  // Khi mở app, đọc token đã lưu và gọi /me để khôi phục phiên đăng nhập
  useEffect(() => {
    // Khôi phục phiên đăng nhập từ token đã lưu khi mở ứng dụng
    async function loadStoredSession() {
      try {
        const storedToken = await getSavedToken();
        if (storedToken) {
          const currentUser = await apiRequest('/me', { token: storedToken });
          setToken(storedToken);
          setUser(currentUser);
        }
      } catch {
        await removeSavedToken();
        setToken(null);
        setUser(null);
      } finally {
        setIsReady(true);
      }
    }

    loadStoredSession();
  }, []);

  // Hàm gọi API tự động đính kèm token đăng nhập hiện tại
  const api = useCallback(
    async (path, options = {}) => {
      try {
        return await apiRequest(path, { ...options, token });
      } catch (error) {
        if (error.status === 401 && token) {
          await removeSavedToken();
          setToken(null);
          setUser(null);
          setNotice('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        }
        throw error;
      }
    },
    [token],
  );

  // Đăng nhập hoặc đăng ký
  async function signIn(mode, credentials) {
    const endpoint = mode === 'register' ? '/auth/register' : '/auth/login';
    const result = await apiRequest(endpoint, { method: 'POST', body: credentials });

    await saveToken(result.accessToken);
    setToken(result.accessToken);
    setUser(result.user);
    setNotice('');
    return result;
  }

  // Đăng xuất
  async function signOut() {
    try {
      if (token) {
        await apiRequest('/auth/logout', { method: 'POST', token });
      }
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất, vẫn xóa token trên máy
    } finally {
      await removeSavedToken();
      setToken(null);
      setUser(null);
    }
  }

  // Cập nhật tên hiển thị
  async function updateProfile(name) {
    const updatedUser = await api('/me', { method: 'PATCH', body: { name } });
    setUser(updatedUser);
    return updatedUser;
  }

  // Xác minh mã OTP 6 số
  async function verifyEmail(code) {
    const updatedUser = await api('/auth/email/verify', { method: 'POST', body: { code } });
    setUser(updatedUser);
    return updatedUser;
  }

  // Đổi mật khẩu và đăng xuất
  async function changePassword(values) {
    const result = await api('/auth/password/change', { method: 'POST', body: values });
    await removeSavedToken();
    setToken(null);
    setUser(null);
    setNotice(result.message);
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isReady,
        notice,
        setNotice,
        api,
        signIn,
        signOut,
        updateProfile,
        verifyEmail,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Hook lấy thông tin người dùng và hàm xác thực từ AuthContext
export function useAuth() {
  return useContext(AuthContext);
}
