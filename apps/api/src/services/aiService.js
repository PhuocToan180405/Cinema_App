import OpenAI from 'openai';
import { ApiError } from '../middleware/errorHandler.js';

// Bỏ dấu tiếng Việt để so khớp tên tỉnh/thành người dùng gõ (vd: "da nang", "sai gon", "hcm")
function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

// Tìm xem trong cuộc trò chuyện người dùng đã nhắc tới tỉnh/thành nào chưa
function detectCityFromConversation(historyMessages, userQuestion, cinemas) {
  const fullText = normalizeText(
    [...(historyMessages || []).map((item) => item.text), userQuestion].join(' '),
  );

  // Hỗ trợ thêm cách gọi tắt phổ biến của TP. Hồ Chí Minh
  if (
    fullText.includes('sai gon') ||
    fullText.includes('hcm') ||
    fullText.includes('ho chi minh')
  ) {
    const hcmCinema = cinemas.find((cinema) => normalizeText(cinema.city).includes('ho chi minh'));
    if (hcmCinema) return hcmCinema.city;
  }

  for (const cinema of cinemas) {
    const normalizedCity = normalizeText(cinema.city);
    if (normalizedCity && fullText.includes(normalizedCity)) {
      return cinema.city;
    }
  }

  return null;
}

// Tách JSON từ câu trả lời của AI (phòng khi AI bọc thêm ```json ... ```)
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
        'Mình chưa rõ ý bạn lắm, bạn thử hỏi về phim đang chiếu hoặc cho mình biết bạn đang ở khu vực nào nhé!',
      recommendations: [],
    };
  }
}

// Dịch vụ gọi API AI (Groq hoặc OpenAI) kèm dữ liệu phim & suất chiếu thật từ MySQL
export function createAiService(prisma, config) {
  const isGroq = config.AI_PROVIDER === 'groq';
  const apiKey = isGroq ? config.GROQ_API_KEY : config.OPENAI_API_KEY;
  const modelName = isGroq ? config.GROQ_MODEL : config.OPENAI_MODEL;
  const isReady = ['groq', 'openai'].includes(config.AI_PROVIDER) && Boolean(apiKey && modelName);

  const client = isReady
    ? new OpenAI({
        apiKey,
        baseURL: isGroq ? 'https://api.groq.com/openai/v1' : 'https://api.openai.com/v1',
        timeout: config.AI_TIMEOUT_MS,
      })
    : null;

  // Gọi API AI trả lời 1 lượt chat trực tiếp
  async function askCinemaAssistant(historyMessages, userQuestion) {
    if (!isReady || !client) {
      throw new ApiError(
        503,
        'AI_UNAVAILABLE',
        'Trợ lý AI chưa được cấu hình API key trong file .env.',
      );
    }

    const [movies, cinemas] = await Promise.all([
      prisma.movie.findMany({
        where: { status: { in: ['SHOWING', 'UPCOMING'] } },
        orderBy: [{ displayOrder: 'asc' }, { title: 'asc' }],
        take: 12,
      }),
      prisma.cinema.findMany({
        where: { isActive: true },
        orderBy: [{ city: 'asc' }, { name: 'asc' }],
      }),
    ]);

    // Chỉ tải suất chiếu khi đã biết người dùng đang ở khu vực nào để prompt gọn, tránh quá tải token
    const detectedCity = detectCityFromConversation(historyMessages, userQuestion, cinemas);
    let showtimes = [];
    if (detectedCity) {
      showtimes = await prisma.showtime.findMany({
        where: {
          status: 'ON_SALE',
          startsAt: { gt: new Date() },
          movie: { status: 'SHOWING' },
          auditorium: {
            isActive: true,
            cinema: { isActive: true, city: detectedCity },
          },
        },
        include: {
          movie: { select: { id: true, title: true } },
          auditorium: { include: { cinema: true } },
        },
        orderBy: { startsAt: 'asc' },
        take: 15,
      });
    }

    const availableCities = Array.from(new Set(cinemas.map((cinema) => cinema.city))).join(', ');
    const currentVnTime = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

    const movieListText = movies
      .map((movie) => {
        const statusLabel = movie.status === 'SHOWING' ? 'Đang chiếu' : 'Sắp chiếu';
        const shortDescription = String(movie.description || '').slice(0, 90);
        return `ID:${movie.id} | ${movie.title} | ${movie.genre} | ${movie.ageRating} | ${movie.durationMinutes}p | ${statusLabel} | ĐD:${movie.director || '-'} | DV:${movie.cast || '-'} | ${shortDescription}`;
      })
      .join('\n');

    let showtimeSection = `CHƯA RÕ KHU VỰC KHÁCH HÀNG (rạp hiện có tại: ${availableCities}). Nếu khách muốn xem giờ chiếu cụ thể hoặc đặt vé, hãy hỏi khách đang ở khu vực nào và để showtimeId=null.`;
    if (detectedCity) {
      const showtimeLines = showtimes.map((showtime) => {
        const startText = new Date(showtime.startsAt).toLocaleString('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh',
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });
        return `ID:${showtime.id} | Phim:${showtime.movieId} | ${showtime.auditorium.cinema.name} | ${showtime.auditorium.name} | ${showtime.format} | ${startText} | ${Math.round(showtime.standardPrice / 1000)}k`;
      });
      showtimeSection = `SUẤT CHIẾU TẠI ${detectedCity.toUpperCase()}:\n${showtimeLines.join('\n') || 'Chưa có suất chiếu mở bán.'}`;
    }

    const systemPrompt = `Bạn là Trợ lý Điện ảnh của rạp Cinema. Trả lời tiếng Việt tự nhiên, ngắn gọn, không dùng dấu ** markdown.
Giờ Việt Nam hiện tại: ${currentVnTime}
Khu vực có rạp: ${availableCities}
PHIM HIỆN CÓ:
${movieListText}

${showtimeSection}

Quy tắc: Không bịa tên phim hay giờ chiếu ngoài danh sách trên. Phim sắp chiếu để showtimeId=null.
Trả về DUY NHẤT JSON dạng:
{"text":"câu trả lời","recommendations":[{"movieId":1,"showtimeId":null,"reason":"lý do ngắn"}]} (tối đa 3 phim, hoặc []).`;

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
      if (isGroq && modelName.startsWith('openai/gpt-oss')) {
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
        people: 1,
        reason: item.reason || '',
      });
    }

    return {
      text: parsedAnswer.text || 'Đây là một vài gợi ý phù hợp cho bạn!',
      cards,
    };
  }

  return {
    isReady,
    modelName,
    askCinemaAssistant,
  };
}
