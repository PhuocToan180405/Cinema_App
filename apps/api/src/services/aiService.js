import OpenAI from 'openai';
import { ApiError } from '../middleware/errorHandler.js';

// Dịch vụ gọi trực tiếp API AI (Groq hoặc OpenAI) kèm dữ liệu phim & suất chiếu thật từ DB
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

  // Lấy danh sách phim đang chiếu và suất chiếu sắp tới từ DB để đưa vào prompt AI
  async function loadCinemaContext() {
    const now = new Date();
    const [movies, showtimes] = await Promise.all([
      prisma.movie.findMany({
        where: { status: { in: ['SHOWING', 'UPCOMING'] } },
        orderBy: [{ displayOrder: 'asc' }, { title: 'asc' }],
        take: 20,
      }),
      prisma.showtime.findMany({
        where: {
          status: 'ON_SALE',
          startsAt: { gt: now },
          movie: { status: 'SHOWING' },
        },
        include: {
          movie: true,
          auditorium: { include: { cinema: true } },
        },
        orderBy: { startsAt: 'asc' },
        take: 40,
      }),
    ]);

    return { movies, showtimes };
  }

  // Gọi API AI trả lời 1 lượt chat trực tiếp
  async function askCinemaAssistant(historyMessages, userQuestion) {
    if (!isReady || !client) {
      throw new ApiError(
        503,
        'AI_UNAVAILABLE',
        'Trợ lý AI chưa được cấu hình API key trong file .env.',
      );
    }

    const { movies, showtimes } = await loadCinemaContext();
    const currentVnTime = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

    const movieListText = movies
      .map(
        (movie) =>
          `- ID: ${movie.id} | Tên: ${movie.title} | Thể loại: ${movie.genre} | Tuổi: ${movie.ageRating} | Thời lượng: ${movie.durationMinutes} phút | Trạng thái: ${movie.status} | Mô tả: ${movie.description}`,
      )
      .join('\n');

    const showtimeListText = showtimes
      .map((showtime) => {
        const startText = new Date(showtime.startsAt).toLocaleString('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
        return `- ShowtimeID: ${showtime.id} | MovieID: ${showtime.movieId} | Phim: ${showtime.movie.title} | Rạp: ${showtime.auditorium.cinema.name} (${showtime.auditorium.cinema.address}) | Phòng: ${showtime.auditorium.name} | Giờ: ${startText} | Giá vé: ${showtime.standardPrice}đ`;
      })
      .join('\n');

    const systemPrompt = `Bạn là trợ lý tư vấn xem phim thân thiện của rạp Cinema. Trả lời bằng tiếng Việt ngắn gọn, tự nhiên.
Thời gian hiện tại (Việt Nam): ${currentVnTime}

DANH SÁCH PHIM HIỆN CÓ:
${movieListText || '(Chưa có phim)'}

SUẤT CHIẾU SẮP TỚI:
${showtimeListText || '(Chưa có suất chiếu)'}

QUY TẮC:
- Chỉ gợi ý phim và suất chiếu có thật trong danh sách trên. Không tự bịa phim hay giờ chiếu.
- Trả về đúng định dạng JSON hợp lệ (không bọc markdown) theo mẫu:
{
  "text": "Câu trả lời thân thiện cho khách hàng",
  "recommendations": [
    { "movieId": "uuid của phim", "showtimeId": "uuid suất chiếu hoặc null", "reason": "lý do ngắn gọn" }
  ]
}
- Tối đa 3 gợi ý trong recommendations. Nếu khách chỉ hỏi chung chung thì recommendations là mảng rỗng [].`;

    const recentHistory = (historyMessages || []).slice(-10).map((message) => ({
      role: message.role,
      content: message.text,
    }));

    let completion;
    try {
      completion = await client.chat.completions.create({
        model: modelName,
        temperature: 0.4,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          ...recentHistory,
          { role: 'user', content: userQuestion },
        ],
      });
    } catch (error) {
      console.error('Lỗi gọi AI API:', error?.message || error);
      throw new ApiError(
        503,
        'AI_UNAVAILABLE',
        'Trợ lý AI đang bận hoặc chưa kết nối được. Bạn thử lại sau nhé.',
      );
    }

    const rawContent = completion.choices?.[0]?.message?.content || '';
    let parsedAnswer = { text: rawContent, recommendations: [] };

    try {
      parsedAnswer = JSON.parse(rawContent);
    } catch {
      parsedAnswer = {
        text: rawContent || 'Mình chưa rõ câu hỏi lắm, bạn có thể hỏi về phim đang chiếu hoặc giờ chiếu nhé.',
        recommendations: [],
      };
    }

    const movieMap = new Map(movies.map((movie) => [movie.id, movie]));
    const showtimeMap = new Map(showtimes.map((showtime) => [showtime.id, showtime]));
    const cards = [];

    for (const item of (parsedAnswer.recommendations || []).slice(0, 3)) {
      const movie = movieMap.get(item.movieId);
      if (!movie) continue;

      const showtime = item.showtimeId ? showtimeMap.get(item.showtimeId) : null;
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
