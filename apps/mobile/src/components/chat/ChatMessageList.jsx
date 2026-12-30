import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, commonStyles } from '../../theme/colors';
import { formatDate, formatMoney, formatTime, getDayKey } from '../../utils/format';
import { AppText } from '../common/AppText';
import { AppIcon } from '../common/AppIcon';
import { AppButton } from '../common/AppButton';
import { MoviePoster } from '../movie/MoviePoster';

// Hiển thị danh sách tin nhắn hội thoại và các thẻ phim AI gợi ý
export function ChatMessageList({ messages = [] }) {
  const router = useRouter();

  return messages.map((message) => {
    const isUser = message.role === 'user';

    return (
      <View key={message.id} style={{ marginBottom: 17 }}>
        {!isUser && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8 }}>
            <AppIcon name="spark" color={colors.amber} size={15} />
            <AppText style={{ fontSize: 10, color: colors.amber, letterSpacing: 1 }}>
              TRỢ LÝ CINEMA
            </AppText>
          </View>
        )}

        <View
          style={{
            alignSelf: isUser ? 'flex-end' : 'flex-start',
            maxWidth: '94%',
            padding: 14,
            backgroundColor: isUser ? '#362a1c' : '#171d27',
            borderRadius: 14,
            borderWidth: 1,
            borderColor: isUser ? '#61492d' : colors.border,
          }}
        >
          <AppText selectable style={{ lineHeight: 23, fontSize: 13 }}>
            {message.text}
          </AppText>
        </View>

        {(message.cards || []).map((card) => (
          <View
            key={card.showtimeId || card.id}
            style={{
              marginTop: 12,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              overflow: 'hidden',
              backgroundColor: colors.surface,
            }}
          >
            <View style={{ padding: 14, flexDirection: 'row', gap: 12 }}>
              <MoviePoster
                movie={card}
                variant="thumbnail"
                style={{ width: 58, height: 83, borderRadius: 6 }}
              />
              <View style={{ flex: 1 }}>
                <AppText style={{ fontFamily: 'BeVietnamSemi', fontSize: 15 }}>
                  {card.title}
                </AppText>
                <AppText style={[commonStyles.mutedText, { marginTop: 5 }]}>
                  {card.ageRating} · {card.genre} · {card.durationMinutes} phút
                </AppText>
                {Boolean(card.showtimeId) && (
                  <>
                    <AppText style={commonStyles.mutedText}>
                      {card.cinemaName} · {formatTime(card.startsAt)} · {formatDate(card.startsAt)}
                    </AppText>
                    {Boolean(card.totalFrom) && (
                      <AppText style={{ color: colors.amber, marginTop: 6, fontSize: 12 }}>
                        Từ {formatMoney(card.totalFrom)} / vé
                      </AppText>
                    )}
                  </>
                )}
                {Boolean(card.reason) && (
                  <AppText style={[commonStyles.mutedText, { marginTop: 6 }]}>
                    {card.reason}
                  </AppText>
                )}
              </View>
            </View>
            <AppButton
              secondary
              title="Xem suất chiếu"
              style={{ borderRadius: 0, borderWidth: 0, borderTopWidth: 1 }}
              onPress={() =>
                router.push({
                  pathname: '/movie/[id]',
                  params: {
                    id: card.id,
                    ...(card.showtimeId
                      ? { showtimeId: card.showtimeId, date: getDayKey(card.startsAt) }
                      : {}),
                  },
                })
              }
            />
          </View>
        ))}
      </View>
    );
  });
}
