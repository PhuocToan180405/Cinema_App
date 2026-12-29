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

// Chọn tối đa ~24 suất chiếu đại diện đều cho các phim & tỉnh/thành để tiết kiệm token Groq
function pickBalancedShowtimes(showtimes, maxTotal = 24) {
  const picked = [];
  const countByMovie = new Map();
  const seenMovieCity = new Set();

  // Ưu tiên 1 suất gần nhất cho mỗi cặp (phim, thành phố)
  for (const st of showtimes) {
    if (picked.length >= maxTotal) break;
    const key = `${st.movieId}:${st.auditorium.cinema.city}`;
    const movieCount = countByMovie.get(st.movieId) || 0;
    if (!seenMovieCity.has(key) && movieCount < 3) {
      seenMovieCity.add(key);
      countByMovie.set(st.movieId, movieCount + 1);
      picked.push(st);
    }
  }

  // Nếu còn chỗ, bổ sung thêm các suất gần nhất tiếp theo (tối đa 3 suất/phim)
  if (picked.length < maxTotal) {
    const pickedIds = new Set(picked.map((s) => s.id));
    for (const st of showtimes) {
      if (picked.length >= maxTotal) break;
      if (pickedIds.has(st.id)) continue;
      const movieCount = countByMovie.get(st.movieId) || 0;
      if (movieCount < 3) {
        countByMovie.set(st.movieId, movieCount + 1);
        pickedIds.add(st.id);
        picked.push(st);
      }
    }
  }

  return picked;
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

  // Lấy đầy đủ phim, suất chiếu (kèm số ghế trống & ghế đôi), rạp và sự kiện ưu đãi từ DB
  async function loadCinemaContext() {
    const now = new Date();
    const [movies, allShowtimes, cinemas, events] = await Promise.all([
      prisma.movie.findMany({
        where: { status: { in: ['SHOWING', 'UPCOMING'] } },
        orderBy: [{ displayOrder: 'asc' }, { title: 'asc' }],
        take: 15,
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
        take: 80,
      }),
      prisma.cinema.findMany({
        where: { isActive: true },
        orderBy: [{ city: 'asc' }, { name: 'asc' }],
      }),
      prisma.cinemaEvent.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    const showtimes = pickBalancedShowtimes(allShowtimes, 24);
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

    // Dùng mã ngắn M1..Mn và S1..Sk trong prompt để giảm ~70% token (tránh vượt hạn mức TPM của Groq Free)
    const movieCodeToObj = new Map();
    const movieIdToCode = new Map();
    movies.forEach((movie, idx) => {
      const code = `M${idx + 1}`;
      movieCodeToObj.set(code, movie);
      movieIdToCode.set(movie.id, code);
    });

    const showtimeCodeToObj = new Map();
    showtimes.forEach((st, idx) => {
      showtimeCodeToObj.set(`S${idx + 1}`, st);
    });

    const cinemaListText = cinemas
      .map((c) => `- ${c.name} (${[c.address, c.ward, c.city].filter(Boolean).join(', ')})`)
      .join('\n');

    const eventListText = events
      .map((e) => `- ${e.title}: ${e.description.slice(0, 140)}`)
      .join('\n');

    const movieListText = movies
      .map((movie, idx) => {
        const shortDesc = String(movie.description || '').slice(0, 130);
        const statusText = movie.status === 'SHOWING' ? 'Đang chiếu' : 'Sắp chiếu';
        return `M${idx + 1}|${movie.title}|${movie.genre}|${movie.ageRating}|${movie.durationMinutes}p|${statusText}|ĐD:${movie.director || '-'}|DV:${movie.cast || '-'}|${shortDesc}`;
      })
      .join('\n');

    const showtimeListText = showtimes
      .map((st, idx) => {
        const startText = new Date(st.startsAt).toLocaleString('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh',
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });
        const availStd = st.showtimeSeats.filter(
          (s) => s.status === 'AVAILABLE' && s.seat.type !== 'COUPLE',
        ).length;
        const availCouple = st.showtimeSeats.filter(
          (s) => s.status === 'AVAILABLE' && s.seat.type === 'COUPLE',
        ).length;
        const mCode = movieIdToCode.get(st.movieId) || '';
        const coupleTag =
          availCouple > 0 ? `|Đôi:${Math.round(st.vipPrice / 1000)}k(${availCouple})` : '';
        return `S${idx + 1}|${mCode}|${st.auditorium.cinema.name}(${st.auditorium.cinema.city})|${st.auditorium.name}|${st.format}|${startText}|${Math.round(st.standardPrice / 1000)}k(trống:${availStd})${coupleTag}`;
      })
      .join('\n');

    const systemPrompt = `Bạn là Trợ lý Điện ảnh thân thiện, am hiểu phim của hệ thống rạp Cinema. Trả lời tiếng Việt tự nhiên, sinh động, ngắn gọn và đa dạng (tránh văn mẫu).
Giờ VN hiện tại: ${currentVnTime}

RẠP:
${cinemaListText || '(Trống)'}

ƯU ĐÃI:
${eventListText || '(Trống)'}

PHIM (Mã|Tên|Thể loại|Tuổi|Thời lượng|Trạng thái|Đạo diễn|Diễn viên|Tóm tắt):
${movieListText || '(Trống)'}

SUẤT CHIẾU (Mã|MãPhim|Rạp|Phòng|Định dạng|Giờ|Giá thường|Ghế đôi):
${showtimeListText || '(Trống)'}

APP: Giữ ghế 7 phút, thanh toán VNPAY, nhận vé QR (VE-...). Phòng 01 có ghế đôi hàng cuối. Độ tuổi: P (mọi tuổi), K (<13 có người lớn), T13/T16/T18.
KHẢ NĂNG: Tư vấn theo tâm trạng, hẹn hò/gia đình/nhóm bạn, đạo diễn/diễn viên, so sánh phim, hỏi giá vé/ghế đôi/rạp/ưu đãi, hoặc trò chuyện điện ảnh chung (không từ chối cứng nhắc).
QUY TẮC:
- Phim & giờ chiếu tại Cinema chỉ dùng đúng dữ liệu trên, không bịa. Phim "Sắp chiếu" để showtimeId=null.
- Trả về DUY NHẤT JSON hợp lệ (không bọc markdown):
{"text":"Câu trả lời cho khách","recommendations":[{"movieId":"M1","showtimeId":"S1 hoặc null","reason":"Lý do ngắn gọn"}]}
- Tối đa 3 mục trong recommendations (nếu chỉ hỏi ưu đãi/rạp/cách đặt vé thì để []).`;

    const recentHistory = (historyMessages || []).slice(-6).map((message) => ({
      role: message.role,
      content: message.text,
    }));

    let completion;
    try {
      completion = await client.chat.completions.create({
        model: modelName,
        temperature: 0.7,
        max_tokens: 750,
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

    const movieByUuid = new Map(movies.map((m) => [m.id, m]));
    const showtimeByUuid = new Map(showtimes.map((s) => [s.id, s]));
    const cards = [];
    const seenMovieIds = new Set();

    for (const item of (parsedAnswer.recommendations || []).slice(0, 3)) {
      const movie = movieCodeToObj.get(item.movieId) || movieByUuid.get(item.movieId);
      if (!movie || seenMovieIds.has(movie.id)) continue;
      seenMovieIds.add(movie.id);

      const rawShowtime = item.showtimeId
        ? showtimeCodeToObj.get(item.showtimeId) || showtimeByUuid.get(item.showtimeId)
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
