import React from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { AppText } from '../common/AppText';
import { AppIcon } from '../common/AppIcon';
import { AppButton } from '../common/AppButton';
import { MoviePoster } from './MoviePoster';

const NativeWebView = Platform.OS === 'web' ? null : require('react-native-webview').WebView;

// Tách mã video YouTube từ link (hỗ trợ youtube.com/watch?v=..., youtu.be/..., embed/..., shorts/...)
function extractYouTubeId(url) {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/,
  );
  return match ? match[1] : null;
}

// Tạo trang HTML nhúng YouTube với Referer chuẩn để tránh lỗi 153 trên WebView di động
function buildYouTubePlayerHtml(videoId) {
  return `<!doctype html>
<html>
<head>
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
  <style>
    html, body, iframe {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: #000;
      border: 0;
      overflow: hidden;
    }
  </style>
</head>
<body>
  <iframe
    src="https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1"
    referrerpolicy="strict-origin-when-cross-origin"
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
    allowfullscreen
  ></iframe>
</body>
</html>`;
}

export function TrailerModal({ movie, visible, onClose, fromHome = false }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const nativeWidth = Math.max(260, Math.min(width - 24, ((height - 180) * 16) / 9));
  const nativeHeight = Math.round((nativeWidth * 9) / 16);

  const videoId = extractYouTubeId(movie?.trailerUrl);
  const youtubeWatchUrl = videoId
    ? `https://www.youtube.com/watch?v=${videoId}`
    : movie?.trailerUrl;
  const youtubeEmbedUrl = videoId
    ? `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`
    : null;

  function handleOpenYoutube() {
    if (youtubeWatchUrl) {
      Linking.openURL(youtubeWatchUrl);
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={styles.screen}>
        <View style={[styles.header, { top: Math.max(38, insets.top + 12) }]}>
          <View style={{ flex: 1 }}>
            <AppText style={styles.label}>TRAILER</AppText>
            <AppText style={{ fontFamily: 'BeVietnamSemi', fontSize: 18 }}>{movie?.title}</AppText>
          </View>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <AppIcon name="close" />
          </Pressable>
        </View>

        {Platform.OS === 'web' && visible && youtubeEmbedUrl ? (
          <div
            style={{
              width: 'calc(100% - 32px)',
              maxWidth: 720,
              aspectRatio: '16 / 9',
              position: 'relative',
              backgroundColor: '#000000',
              borderRadius: 12,
              overflow: 'hidden',
            }}
          >
            <iframe
              src={youtubeEmbedUrl}
              title={movie?.title || 'Movie Trailer'}
              referrerPolicy="strict-origin-when-cross-origin"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                border: 'none',
                display: 'block',
              }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <View
            style={{
              width: nativeWidth,
              height: nativeHeight,
              backgroundColor: '#000000',
              justifyContent: 'center',
              alignItems: 'center',
              overflow: 'hidden',
              borderRadius: 12,
            }}
          >
            {visible && videoId && NativeWebView ? (
              <NativeWebView
                source={{
                  html: buildYouTubePlayerHtml(videoId),
                  baseUrl: 'https://www.youtube-nocookie.com',
                }}
                style={[StyleSheet.absoluteFill, { backgroundColor: '#000000' }]}
                allowsFullscreenVideo
                allowsInlineMediaPlayback
                mediaPlaybackRequiresUserAction={false}
                javaScriptEnabled
                domStorageEnabled
                originWhitelist={['*']}
                startInLoadingState
                renderLoading={() => (
                  <View style={styles.loadingOverlay}>
                    <ActivityIndicator color={colors.amber} size="large" />
                  </View>
                )}
              />
            ) : (
              <>
                {movie && (
                  <MoviePoster movie={movie} variant="hero" style={StyleSheet.absoluteFill} />
                )}
                <View style={{ gap: 14, alignItems: 'center' }}>
                  <View style={styles.playCircle}>
                    <AppIcon name="play" size={24} color={colors.amber} />
                  </View>
                  <AppText style={{ fontSize: 12, color: '#fff5e3' }}>
                    Phim này chưa có link trailer YouTube.
                  </AppText>
                </View>
              </>
            )}
          </View>
        )}

        <View style={[styles.footer, { bottom: Math.max(32, insets.bottom + 12) }]}>
          {Boolean(videoId) && Platform.OS !== 'web' && (
            <Pressable onPress={handleOpenYoutube} style={styles.youtubeFallback}>
              <AppText style={{ fontSize: 11, color: colors.muted }}>
                Không phát được? Mở trên YouTube
              </AppText>
            </Pressable>
          )}
          <AppButton
            secondary
            icon="back"
            title={fromHome ? 'Về trang chủ' : 'Quay lại phim'}
            onPress={onClose}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#050609',
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    position: 'absolute',
    left: 22,
    right: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    zIndex: 2,
  },
  label: {
    color: colors.muted,
    fontSize: 10,
    letterSpacing: 2.5,
    marginBottom: 8,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#30353e',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircle: {
    width: 60,
    height: 60,
    borderWidth: 1.5,
    borderColor: '#f4b860cc',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#13100ccc',
  },
  youtubeFallback: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  footer: {
    position: 'absolute',
    left: 22,
    right: 22,
    gap: 6,
  },
});
