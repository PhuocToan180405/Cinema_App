import OpenAI from 'openai';
import { ApiError } from '../middleware/errorHandler.js';

// Tách JSON từ câu trả lời của AI
function parseAiJson(rawContent) {
  const cleaned = String(rawContent || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    return {
      text:
        cleaned ||
        'Mình chưa rõ ý bạn lắm, bạn thử hỏi về phim đang chiếu hoặc khung giờ bạn muốn xem nhé!',
      recommendations: [],
    };
  }
}

// Dịch vụ gọi Groq AI 
export function createAiService(prisma, config) {
  const apiKey = config.GROQ_API_KEY;
  const modelName = config.GROQ_MODEL;
  const isReady = config.AI_PROVIDER === 'groq' && Boolean(apiKey && modelName);

  const client = isReady
    ? new OpenAI({
      apiKey,
      baseURL: 'https://api.groq.com/openai/v1',
      timeout: config.AI_TIMEOUT_MS,
    })
    : null;

  // Gọi API AI trả lời 1 lượt chat trực tiếp theo khu vực khách đã chọn
  async function askCinemaAssistant(historyMessages, userQuestion, selectedCity = '') {
    if (!isReady || !client) {
      throw new ApiError(
        503,
        'AI_UNAVAILABLE',
        'Trợ lý AI chưa được cấu hình API key trong file .env.',
      );
    }

    const cinemaCondition = { isActive: true };
    if (selectedCity) {
      cinemaCondition.city = selectedCity;
    }

    const [movies, showtimes] = await Promise.all([
      prisma.movie.findMany({
        where: { status: { in: ['SHOWING', 'UPCOMING'] } },
        orderBy: [{ displayOrder: 'asc' }, { title: 'asc' }],
        take: 12,
      }),
      prisma.showtime.findMany({
        where: {
          status: 'ON_SALE',
          startsAt: { gt: new Date() },
          movie: { status: 'SHOWING' },
          auditorium: {
            isActive: true,
            cinema: cinemaCondition,
          },
        },
        include: {
          movie: { select: { id: true, title: true } },
          auditorium: { include: { cinema: true } },
        },
        orderBy: { startsAt: 'asc' },
        take: 30,
      }),
    ]);

    const currentVnTime = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

    const movieListText = movies
      .map((movie) => {
        const statusLabel = movie.status === 'SHOWING' ? 'Đang chiếu' : 'Sắp chiếu';
        const shortDescription = String(movie.description || '').slice(0, 90);
        return `movieId:${movie.id} | ${movie.title} | ${movie.genre} | ${movie.ageRating} | ${movie.durationMinutes}p | ${statusLabel} | ĐD:${movie.director || '-'} | DV:${movie.cast || '-'} | ${shortDescription}`;
      })
      .join('\n');

    const showtimeLines = showtimes.map((showtime) => {
      const startText = new Date(showtime.startsAt).toLocaleString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
      return `showtimeId:${showtime.id} | movieId:${showtime.movieId} (${showtime.movie.title}) | ${showtime.auditorium.cinema.name} | ${showtime.format} | ${startText} | ${Math.round(showtime.standardPrice / 1000)}k`;
    });

    const areaHeading = selectedCity
      ? `SUẤT CHIẾU TẠI ${selectedCity.toUpperCase()}`
      : 'SUẤT CHIẾU SẮP TỚI';

    const systemPrompt = `Bạn là Trợ lý Điện ảnh của rạp Cinema. Trả lời tiếng Việt tự nhiên, ngắn gọn, không dùng dấu ** markdown.
Giờ Việt Nam hiện tại: ${currentVnTime}
Khu vực khách đang chọn: ${selectedCity || 'Toàn hệ thống'}
PHIM HIỆN CÓ:
${movieListText}

${areaHeading}:
${showtimeLines.join('\n') || 'Hiện chưa có suất chiếu mở bán tại khu vực này.'}

Quy tắc:
- Chỉ gợi ý phim và suất chiếu có thật trong danh sách trên.
- Nếu khách hỏi buổi sáng/chiều/tối thì chọn đúng khung giờ phù hợp (buổi tối từ 18:00 trở đi).
- Phim nào bạn nhắc gợi ý trong "text" thì PHẢI đưa đầy đủ vào mảng "recommendations" (nên chọn 2-3 phim nếu có nhiều phim phù hợp) kèm đúng showtimeId của suất đó (phim sắp chiếu để showtimeId=null).
Trả về DUY NHẤT JSON dạng:
{"text":"câu trả lời","recommendations":[{"movieId":1,"showtimeId":10,"reason":"lý do ngắn + giờ chiếu"}]}`;

    const recentHistory = (historyMessages || []).slice(-4).map((message) => ({
      role: message.role,
      content: message.text,
    }));

    let completion;
    try {
      const requestParams = {
        model: modelName,
        temperature: 0.7,
        max_completion_tokens: 1000,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          ...recentHistory,
          { role: 'user', content: userQuestion },
        ],
      };
      if (modelName.startsWith('openai/gpt-oss')) {
        requestParams.reasoning_effort = 'low';
      }
      completion = await client.chat.completions.create(requestParams);
    } catch (error) {
      console.error('Lỗi gọi AI:', error?.message || error);
      if (error?.status === 429) {
        throw new ApiError(
          429,
          'AI_RATE_LIMITED',
          'Trợ lý AI đang đạt giới hạn lượt hỏi. Bạn đợi vài giây rồi thử lại nhé.',
        );
      }
      throw new ApiError(
        503,
        'AI_UNAVAILABLE',
        'Trợ lý AI đang bận hoặc chưa kết nối được. Bạn thử lại sau nhé.',
      );
    }

    const rawContent = completion.choices?.[0]?.message?.content || '';
    const parsedAnswer = parseAiJson(rawContent);

    const movieById = new Map(movies.map((movie) => [movie.id, movie]));
    const showtimeById = new Map(showtimes.map((showtime) => [showtime.id, showtime]));
    const cards = [];
    const seenMovieIds = new Set();

    for (const item of (parsedAnswer.recommendations || []).slice(0, 3)) {
      const movie = movieById.get(Number(item.movieId));
      if (!movie || seenMovieIds.has(movie.id)) continue;
      seenMovieIds.add(movie.id);

      const rawShowtime = item.showtimeId ? showtimeById.get(Number(item.showtimeId)) : null;
      const showtime = rawShowtime && rawShowtime.movieId === movie.id ? rawShowtime : null;

      cards.push({
        id: movie.id,
        title: movie.title,
        posterPath: movie.posterPath,
        genre: movie.genre,
        ageRating: movie.ageRating,
        durationMinutes: movie.durationMinutes,
        showtimeId: showtime ? showtime.id : null,
        cinemaName: showtime ? showtime.auditorium.cinema.name : null,
        cinemaAddress: showtime ? showtime.auditorium.cinema.address : null,
        cinemaCity: showtime ? showtime.auditorium.cinema.city : null,
        startsAt: showtime ? showtime.startsAt : null,
        endsAt: showtime ? showtime.endsAt : null,
        totalFrom: showtime ? showtime.standardPrice : null,
        reason: item.reason || '',
      });
    }

    return {
      text: parsedAnswer.text || 'Đây là một vài gợi ý phù hợp cho bạn!',
      cards,
    };
  }

  return {
    askCinemaAssistant,
  };
}
