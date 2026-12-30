import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useFetch } from '../../src/hooks/useFetch';
import { colors, commonStyles } from '../../src/theme/colors';
import { AppText } from '../../src/components/common/AppText';
import { AppIcon } from '../../src/components/common/AppIcon';
import { AppButton } from '../../src/components/common/AppButton';
import { Chip } from '../../src/components/common/Chip';
import { Header, MessageBox, Screen } from '../../src/components/common/ScreenLayout';
import { BottomSheet } from '../../src/components/common/BottomSheet';
import { IconButton } from '../../src/components/common/IconButton';
import { ChatMessageList } from '../../src/components/chat/ChatMessageList';
import { ChatWelcome } from '../../src/components/chat/ChatWelcome';

// Màn hình Trợ lý AI tư vấn phim và suất chiếu theo khu vực khách chọn
export default function ChatScreen() {
  const router = useRouter();
  const { user, api } = useAuth();
  const scrollViewRef = useRef(null);
  const cinemasQuery = useFetch('/cinemas', []);

  const [selectedCity, setSelectedCity] = useState('');
  const [draftMessage, setDraftMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [showLoginSheet, setShowLoginSheet] = useState(false);

  const availableCities = useMemo(() => {
    const cinemas = cinemasQuery.data || [];
    const cityNames = cinemas.map((cinema) => cinema.city).filter(Boolean);
    const uniqueCities = Array.from(new Set(cityNames));
    uniqueCities.sort((first, second) => first.localeCompare(second, 'vi'));
    return uniqueCities;
  }, [cinemasQuery.data]);

  const activeCity = selectedCity || availableCities[0] || '';

  // Gửi câu hỏi lên API AI kèm khu vực đang chọn để lọc đúng suất chiếu gần khách
  async function handleSend(customText) {
    const questionText = (typeof customText === 'string' ? customText : draftMessage).trim();
    if (!questionText || sending) return;

    if (!user) {
      setShowLoginSheet(true);
      return;
    }

    const recentHistory = messages.slice(-8).map((item) => ({
      role: item.role,
      text: item.text,
    }));

    const userMessage = {
      id: 'user-' + Date.now(),
      role: 'user',
      text: questionText,
    };

    setSending(true);
    setError('');
    setDraftMessage('');
    setMessages((prev) => [...prev, userMessage]);

    try {
      const reply = await api('/ai/chat', {
        method: 'POST',
        body: {
          text: questionText,
          city: activeCity,
          history: recentHistory,
        },
      });

      const assistantMessage = {
        id: 'ai-' + Date.now(),
        role: 'assistant',
        text: reply.text,
        cards: reply.cards || [],
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setError(err.message);
      setMessages((prev) => prev.filter((item) => item.id !== userMessage.id));
    } finally {
      setSending(false);
    }
  }

  return (
    <Screen>
      <Header
        title="Trợ lý điện ảnh"
        subtitle={
          activeCity
            ? `Gợi ý phim & suất chiếu tại ${activeCity}`
            : 'Gợi ý phim & suất chiếu bằng AI'
        }
        right={
          <IconButton
            name="refresh"
            onPress={() => {
              setMessages([]);
              setDraftMessage('');
              setError('');
            }}
          />
        }
      />

      {availableCities.length > 0 && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 20,
            paddingBottom: 10,
            borderBottomWidth: 1,
            borderColor: colors.border,
          }}
        >
          <AppIcon name="pin" size={14} color={colors.amber} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 7 }}
          >
            {availableCities.map((city) => (
              <Chip key={city} active={activeCity === city} onPress={() => setSelectedCity(city)}>
                {city}
              </Chip>
            ))}
          </ScrollView>
        </View>
      )}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollViewRef}
          onContentSizeChange={() => {
            if (messages.length > 0) {
              scrollViewRef.current?.scrollToEnd({ animated: true });
            }
          }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingTop: 12, paddingHorizontal: 20, paddingBottom: 22 }}
        >
          {messages.length === 0 && <ChatWelcome onSelectPrompt={setDraftMessage} />}

          <ChatMessageList messages={messages} />

          {sending && (
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}
            >
              <ActivityIndicator color={colors.amber} />
              <AppText style={commonStyles.mutedText}>Trợ lý AI đang tìm phim phù hợp…</AppText>
            </View>
          )}

          {Boolean(error) && (
            <View style={{ marginTop: 12, gap: 10 }}>
              <MessageBox error>{error}</MessageBox>
              <AppButton
                secondary
                title="Tìm phim ở Khám phá"
                onPress={() => router.navigate('/explore')}
              />
            </View>
          )}
        </ScrollView>

        <View
          style={{
            paddingTop: 12,
            paddingHorizontal: 15,
            paddingBottom: 15,
            borderTopWidth: 1,
            borderColor: colors.border,
            backgroundColor: '#10141b',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 9 }}>
            <TextInput
              value={draftMessage}
              onChangeText={setDraftMessage}
              placeholder="Bạn muốn xem gì hôm nay?"
              placeholderTextColor={colors.muted}
              multiline
              maxLength={600}
              style={[
                commonStyles.input,
                {
                  flex: 1,
                  minHeight: 46,
                  maxHeight: 120,
                  paddingVertical: 11,
                  lineHeight: 20,
                  backgroundColor: '#1a202b',
                  borderColor: '#303848',
                  borderRadius: 11,
                  textAlignVertical: 'center',
                },
              ]}
            />
            <Pressable
              onPress={() => handleSend()}
              disabled={sending}
              style={{
                width: 44,
                height: 44,
                borderRadius: 11,
                backgroundColor: colors.amber,
                opacity: sending ? 0.5 : 1,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppIcon name="send" color="#231a10" />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <BottomSheet
        title="Đăng nhập để trò chuyện"
        visible={showLoginSheet}
        onClose={() => setShowLoginSheet(false)}
      >
        <View style={{ gap: 14 }}>
          <MessageBox>Đăng nhập để hỏi trợ lý AI gợi ý phim và suất chiếu phù hợp.</MessageBox>
          <AppButton
            title="Đăng nhập"
            onPress={() => {
              setShowLoginSheet(false);
              router.push({ pathname: '/login', params: { returnTo: '/chat' } });
            }}
          />
        </View>
      </BottomSheet>
    </Screen>
  );
}
