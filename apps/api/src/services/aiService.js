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

// Chọn tối đa ~16 suất chiếu đại diện đều cho các phim & tỉnh/thành để tối ưu hạn mức TPM Groq Free
function pickBalancedShowtimes(showtimes, maxTotal = 16) {
  const pickedShowtimes = [];
  const countByMovie = new Map();
  const seenMovieCity = new Set();

  // Ưu tiên 1 suất gần nhất cho mỗi phim (và mỗi tỉnh/thành)
  for (const showtime of showtimes) {
    if (pickedShowtimes.length >= maxTotal) break;
    const movieCityKey = `${showtime.movieId}:${showtime.auditorium.cinema.city}`;
    const movieCount = countByMovie.get(showtime.movieId) || 0;
    if (!seenMovieCity.has(movieCityKey) && movieCount < 2) {
      seenMovieCity.add(movieCityKey);
      countByMovie.set(showtime.movieId, movieCount + 1);
      pickedShowtimes.push(showtime);
    }
  }

  if (pickedShowtimes.length < maxTotal) {
    const pickedIds = new Set(pickedShowtimes.map((item) => item.id));
    for (const showtime of showtimes) {
      if (pickedShowtimes.length >= maxTotal) break;
      if (pickedIds.has(showtime.id)) continue;
      const movieCount = countByMovie.get(showtime.movieId) || 0;
      if (movieCount < 2) {
        countByMovie.set(showtime.movieId, movieCount + 1);
        pickedIds.add(showtime.id);
        pickedShowtimes.push(showtime);
      }
    }
  }

  return pickedShowtimes;
}

// Dịch vụ gọi trực tiếp API AI (Groq hoặc OpenAI) kèm ngữ cảnh phim, suất chiếu, rạp & ưu đãi thật từ DB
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

  // Lấy đầy đủ phim, suất chiếu (kèm số ghế trống & ghế đôi) và danh sách rạp từ DB
  async function loadCinemaContext() {
    const now = new Date();
    const [movies, allShowtimes, cinemas] = await Promise.all([
      prisma.movie.findMany({
        where: { status: { in: ['SHOWING', 'UPCOMING'] } },
        orderBy: [{ displayOrder: 'asc' }, { title: 'asc' }],
        take: 12,
      }),
      prisma.showtime.findMany({
        where: {
          status: 'ON_SALE',
          startsAt: { gt: now },
          movie: { status: 'SHOWING' },
        },
        include: {
          movie: { select: { id: true, title: true } },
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
        orderBy: [{ city: 'asc' }, { name: 'asc' }],
      }),
    ]);

    const showtimes = pickBalancedShowtimes(allShowtimes, 16);
    return { movies, showtimes, cinemas };
  }

  // Gọi completion kèm dự phòng model trên Groq khi gặp lỗi giới hạn TPM (429) hoặc lỗi JSON (400)
  async function requestCompletion(messages) {
    const candidates = isGroq
      ? [
          { model: modelName, jsonMode: true },
          ...(modelName !== 'openai/gpt-oss-120b'
            ? [{ model: 'openai/gpt-oss-120b', jsonMode: true }]
            : []),
          { model: modelName, jsonMode: false },
        ]
      : [{ model: modelName, jsonMode: true }];

    let lastError = null;
    for (const candidate of candidates) {
      try {
        const params = {
          model: candidate.model,
          temperature: 0.7,
          max_completion_tokens: 1200,
          messages,
        };
        if (candidate.jsonMode) {
          params.response_format = { type: 'json_object' };
        }
        if (isGroq && candidate.model.startsWith('openai/gpt-oss')) {
          params.reasoning_effort = 'low';
        }
        return await client.chat.completions.create(params);
      } catch (error) {
        lastError = error;
        const status = error?.status;
        console.error(
          `Lỗi gọi AI (${candidate.model}, json=${candidate.jsonMode}):`,
          error?.message || error,
        );
        // Chỉ thử model dự phòng khi bị 429 (hết TPM), 400 (lỗi JSON), 404 hoặc 5xx
        if (![400, 404, 413, 429, 500, 502, 503].includes(status)) {
          break;
        }
      }
    }

    if (lastError?.status === 429) {
      throw new ApiError(
        429,
        'AI_RATE_LIMITED',
        'Trợ lý AI đang đạt giới hạn lượt hỏi trong phút. Bạn đợi khoảng 15–30 giây rồi gửi lại nhé.',
      );
    }

    throw new ApiError(
      503,
      'AI_UNAVAILABLE',
      'Trợ lý AI đang bận hoặc chưa kết nối được. Bạn thử lại sau nhé.',
    );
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

    const { movies, showtimes, cinemas } = await loadCinemaContext();
    const currentVnTime = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

    // Dùng mã ngắn M1..Mn và S1..Sk trong prompt để tiết kiệm ~75% token
    const movieByCode = new Map();
    const movieIdToCode = new Map();
    movies.forEach((movie, index) => {
      const code = `M${index + 1}`;
      movieByCode.set(code, movie);
      movieIdToCode.set(movie.id, code);
    });

    const showtimeByCode = new Map();
    showtimes.forEach((showtime, index) => {
      showtimeByCode.set(`S${index + 1}`, showtime);
    });

    const cinemaListText = cinemas
      .map((cinema) => `${cinema.name}(${[cinema.ward, cinema.city].filter(Boolean).join(', ')})`)
      .join('; ');

    const movieListText = movies
      .map((movie, index) => {
        const shortDescription = String(movie.description || '').slice(0, 85);
        const statusLabel = movie.status === 'SHOWING' ? 'Chiếu' : 'Sắp';
        return `M${index + 1}|${movie.title}|${movie.genre}|${movie.ageRating}|${movie.durationMinutes}p|${statusLabel}|ĐD:${movie.director || '-'}|DV:${movie.cast || '-'}|${shortDescription}`;
      })
      .join('\n');

    const showtimeListText = showtimes
      .map((showtime, index) => {
        const startText = new Date(showtime.startsAt).toLocaleString('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh',
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });
        const availableStandardCount = showtime.showtimeSeats.filter(
          (showtimeSeat) =>
            showtimeSeat.status === 'AVAILABLE' && showtimeSeat.seat.type !== 'COUPLE',
        ).length;
        const availableCoupleCount = showtime.showtimeSeats.filter(
          (showtimeSeat) =>
            showtimeSeat.status === 'AVAILABLE' && showtimeSeat.seat.type === 'COUPLE',
        ).length;
        const movieCode = movieIdToCode.get(showtime.movieId) || '';
        const couplePriceTag =
          availableCoupleCount > 0
            ? `|Đôi:${Math.round(showtime.couplePrice / 1000)}k(${availableCoupleCount})`
            : '';
        return `S${index + 1}|${movieCode}|${showtime.auditorium.cinema.name}(${showtime.auditorium.cinema.city})|${showtime.auditorium.name}|${showtime.format}|${startText}|${Math.round(showtime.standardPrice / 1000)}k(${availableStandardCount})${couplePriceTag}`;
      })
      .join('\n');

    const systemPrompt = `Trợ lý Điện ảnh rạp Cinema. Trả lời tiếng Việt tự nhiên, ngắn gọn, đa dạng. Giờ VN: ${currentVnTime}
RẠP: ${cinemaListText}
PHIM (Mã|Tên|Thể loại|Tuổi|Phút|TT|Đạo diễn|Diễn viên|Tóm tắt):
${movieListText}
SUẤT (Mã|Phim|Rạp|Phòng|ĐDạng|Giờ|Giá(trống)|Ghế đôi):
${showtimeListText}
APP: Giữ ghế 7p, thanh toán VNPAY, vé QR. Phòng 01 có ghế đôi. Tuổi: P/K/T13/T16/T18.
Tư vấn theo tâm trạng, cặp đôi, gia đình, đạo diễn/diễn viên, so sánh phim, giá vé/rạp hoặc hỏi điện ảnh chung. Không bịa giờ chiếu tại Cinema. Phim "Sắp" để showtimeId=null.
Không ghi mã nội bộ (M1, S1...) và không dùng markdown ** trong "text" (chỉ viết tên phim, rạp, giờ chiếu tự nhiên).
Trả DUY NHẤT JSON: {"text":"...","recommendations":[{"movieId":"M1","showtimeId":"S1 hoặc null","reason":"..."}]} (tối đa 3 phim, hoặc []).`;

    const recentHistory = (historyMessages || []).slice(-4).map((message) => ({
      role: message.role,
      content: message.text,
    }));

    const completion = await requestCompletion([
      { role: 'system', content: systemPrompt },
      ...recentHistory,
      { role: 'user', content: userQuestion },
    ]);

    const rawContent = completion.choices?.[0]?.message?.content || '';
    const parsedAnswer = parseAiJson(rawContent);

    const movieById = new Map(movies.map((movie) => [movie.id, movie]));
    const showtimeById = new Map(showtimes.map((showtime) => [showtime.id, showtime]));
    const cards = [];
    const seenMovieIds = new Set();

    for (const item of (parsedAnswer.recommendations || []).slice(0, 3)) {
      const movie = movieByCode.get(item.movieId) || movieById.get(Number(item.movieId));
      if (!movie || seenMovieIds.has(movie.id)) continue;
      seenMovieIds.add(movie.id);

      const rawShowtime = item.showtimeId
        ? showtimeByCode.get(item.showtimeId) || showtimeById.get(Number(item.showtimeId))
        : null;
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
