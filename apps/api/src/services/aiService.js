import OpenAI from 'openai';
import { ApiError } from '../middleware/errorHandler.js';

// Tách JSON an toàn phòng khi model bọc kết quả trong markdown ```json ... ```
function parseAiJson(rawContent) {
  const cleaned = String(rawContent || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // Bỏ qua, trả fallback bên dưới
      }
    }
    return {
      text:
        cleaned ||
        'Mình chưa rõ ý bạn lắm, bạn thử hỏi về phim đang chiếu, diễn viên, giờ chiếu hoặc ưu đãi tại rạp nhé!',
      recommendations: [],
    };
  }
}

// Dịch vụ gọi trực tiếp API AI (Groq hoặc OpenAI) kèm toàn bộ ngữ cảnh phim, suất chiếu, rạp & ưu đãi thật từ DB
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

  // Lấy đầy đủ phim, suất chiếu (kèm số ghế trống & ghế đôi), rạp và sự kiện ưu đãi từ DB
  async function loadCinemaContext() {
    const now = new Date();
    const [movies, showtimes, cinemas, events] = await Promise.all([
      prisma.movie.findMany({
        where: { status: { in: ['SHOWING', 'UPCOMING'] } },
        orderBy: [{ displayOrder: 'asc' }, { title: 'asc' }],
        take: 25,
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
          showtimeSeats: {
            select: {
              status: true,
              seat: { select: { type: true } },
            },
          },
        },
        orderBy: { startsAt: 'asc' },
        take: 60,
      }),
      prisma.cinema.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
      }),
      prisma.cinemaEvent.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    return { movies, showtimes, cinemas, events };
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

    const { movies, showtimes, cinemas, events } = await loadCinemaContext();
    const currentVnTime = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

    const cinemaListText = cinemas
      .map((c) => `- ${c.name}: ${[c.address, c.ward, c.city].filter(Boolean).join(', ')}`)
      .join('\n');

    const eventListText = events.map((e) => `- ${e.title}: ${e.description}`).join('\n');

    const movieListText = movies
      .map(
        (movie) =>
          `- ID: ${movie.id} | Tên: ${movie.title} | Thể loại: ${movie.genre} | Độ tuổi: ${movie.ageRating} | Thời lượng: ${movie.durationMinutes} phút | Trạng thái: ${movie.status === 'SHOWING' ? 'Đang chiếu' : 'Sắp chiếu'} | Đạo diễn: ${movie.director || 'Chưa rõ'} | Diễn viên: ${movie.cast || 'Chưa rõ'} | Nội dung: ${movie.description}`,
      )
      .join('\n');

    const showtimeListText = showtimes
      .map((showtime) => {
        const startText = new Date(showtime.startsAt).toLocaleString('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh',
          weekday: 'short',
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });
        const availableStandard = showtime.showtimeSeats.filter(
          (s) => s.status === 'AVAILABLE' && s.seat.type !== 'COUPLE',
        ).length;
        const availableCouple = showtime.showtimeSeats.filter(
          (s) => s.status === 'AVAILABLE' && s.seat.type === 'COUPLE',
        ).length;
        const coupleInfo =
          availableCouple > 0
            ? ` | Có ghế đôi (trống ${availableCouple}, giá ${showtime.vipPrice.toLocaleString('vi-VN')}đ)`
            : '';
        return `- ShowtimeID: ${showtime.id} | MovieID: ${showtime.movieId} | Phim: ${showtime.movie.title} | Rạp: ${showtime.auditorium.cinema.name} | Phòng: ${showtime.auditorium.name} | Định dạng: ${showtime.format} | Giờ: ${startText} | Ghế thường trống: ${availableStandard} (${showtime.standardPrice.toLocaleString('vi-VN')}đ)${coupleInfo}`;
      })
      .join('\n');

    const systemPrompt = `Bạn là Trợ lý Điện ảnh thông minh, am hiểu phim và thân thiện của hệ thống rạp Cinema. Trả lời bằng tiếng Việt tự nhiên, sinh động, đa dạng cách diễn đạt (tránh văn mẫu lặp lại).

Thời gian hiện tại (Việt Nam): ${currentVnTime}

HỆ THỐNG RẠP:
${cinemaListText || '(Chưa có thông tin rạp)'}

CHƯƠNG TRÌNH ƯU ĐÃI & SỰ KIỆN ĐANG CÓ:
${eventListText || '(Chưa có sự kiện)'}

DANH SÁCH PHIM TẠI RẠP:
${movieListText || '(Chưa có phim)'}

SUẤT CHIẾU SẮP TỚI:
${showtimeListText || '(Chưa có suất chiếu)'}

THÔNG TIN QUY TRÌNH ĐẶT VÉ TRÊN APP:
- Chọn phim -> chọn ngày & suất chiếu -> chọn ghế (ghế thường hoặc ghế đôi hàng cuối ở Phòng 01, đồng bộ real-time) -> giữ ghế 7 phút -> thanh toán qua VNPAY -> nhận vé điện tử kèm mã QR (VE-...) tại mục "Vé của tôi" để nhân viên quét vào rạp.
- Phân loại độ tuổi: P (Mọi lứa tuổi), K (Dưới 13 tuổi có người bảo hộ), T13 (13+), T16 (16+), T18 (18+).

KHẢ NĂNG TƯ VẤN ĐA DẠNG:
1. Gợi ý phim theo tâm trạng, người đi cùng (hẹn hò cặp đôi có ghế đôi, gia đình/trẻ nhỏ, nhóm bạn, đi một mình), thể loại, thời lượng, độ tuổi, hoặc khung giờ (chiều/tối/cuối tuần).
2. Tra cứu theo Đạo diễn, Diễn viên, so sánh 2 bộ phim, tóm tắt điểm hấp dẫn (không spoil kết phim).
3. Tư vấn giá vé, số ghế trống, phòng có ghế đôi, địa chỉ rạp, sự kiện ưu đãi và hướng dẫn sử dụng app.
4. Nếu khách hỏi chuyện điện ảnh chung hoặc hỏi phim không có tại rạp: vẫn trò chuyện, giải thích tự nhiên và khéo léo gợi ý 1-2 phim tương đồng đang chiếu tại rạp (nếu phù hợp).

QUY TẮC BẮT BUỘC:
- Khi nêu suất chiếu, giá vé, rạp hay phim đang chiếu tại Cinema: CHỈ dùng đúng dữ liệu thật từ danh sách trên, tuyệt đối không bịa giờ chiếu hay ID.
- Phim có trạng thái "Sắp chiếu" chưa có suất chiếu -> để "showtimeId": null.
- Luôn trả về DUY NHẤT một JSON hợp lệ (không bọc markdown) theo cấu trúc:
{
  "text": "Câu trả lời chi tiết, tự nhiên, trình bày dễ đọc cho khách hàng",
  "recommendations": [
    { "movieId": "uuid của phim trong danh sách", "showtimeId": "uuid suất chiếu phù hợp hoặc null", "reason": "lý do ngắn gọn, cụ thể theo đúng yêu cầu của khách" }
  ]
}
- Tối đa 3 phim trong recommendations. Nếu khách chỉ hỏi thông tin rạp, ưu đãi, cách đặt vé hoặc trò chuyện chung không cần thẻ phim thì recommendations là [].`;

    const recentHistory = (historyMessages || []).slice(-10).map((message) => ({
      role: message.role,
      content: message.text,
    }));

    let completion;
    try {
      completion = await client.chat.completions.create({
        model: modelName,
        temperature: 0.7,
        max_tokens: 1024,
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
    const parsedAnswer = parseAiJson(rawContent);

    const movieMap = new Map(movies.map((movie) => [movie.id, movie]));
    const showtimeMap = new Map(showtimes.map((showtime) => [showtime.id, showtime]));
    const cards = [];
    const seenMovieIds = new Set();

    for (const item of (parsedAnswer.recommendations || []).slice(0, 3)) {
      const movie = movieMap.get(item.movieId);
      if (!movie || seenMovieIds.has(movie.id)) continue;
      seenMovieIds.add(movie.id);

      const rawShowtime = item.showtimeId ? showtimeMap.get(item.showtimeId) : null;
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
