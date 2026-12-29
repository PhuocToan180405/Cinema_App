import { fileURLToPath } from 'node:url';
import { readConfig } from '../../apps/api/src/config.js';
import { createDatabase } from '../../apps/api/src/database.js';
import { hashPassword } from '../../apps/api/src/routes/auth.routes.js';

const LEGACY_PLACEHOLDER_SLUGS = ['sand', 'stars', 'forest', 'green', 'ocean'];

// Ảnh thật 16:9 chủ đề rạp chiếu phim, bắp nước & khán giả (đã xác minh HTTP 200)
const BANNER_IMAGES = {
  theaterSeats:
    'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80',
  popcornCombo:
    'https://images.unsplash.com/photo-1585647347384-2593bc35786b?auto=format&fit=crop&w=1200&q=80',
  blockbusterAudience:
    'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1200&q=80',
};

// 10 bộ phim thật với poster TMDB chất lượng cao, trailer YouTube chính chủ, đạo diễn & dàn diễn viên thật
const SAMPLE_MOVIES = [
  {
    slug: 'dune-part-two',
    title: 'Dune: Hành Tinh Cát – Phần 2',
    description:
      'Paul Atreides sát cánh cùng Chani và tộc người Fremen trên sa mạc Arrakis để trả thù những kẻ đã hủy diệt gia tộc mình. Đứng giữa tình yêu và vận mệnh vũ trụ, anh phải ngăn chặn tương lai thảm khốc mà chỉ mình anh nhìn thấy.',
    genre: 'Khoa học viễn tưởng',
    director: 'Denis Villeneuve',
    cast: 'Timothée Chalamet, Zendaya, Rebecca Ferguson, Javier Bardem, Austin Butler',
    durationMinutes: 166,
    ageRating: 'T16',
    posterPath: 'https://image.tmdb.org/t/p/w780/6izwz7rsy95ARzTR3poZ8H6c5pp.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=Way9Dexny3w',
    status: 'SHOWING',
    tagline: 'LONG LIVE THE FIGHTERS',
    displayOrder: 0,
  },
  {
    slug: 'inside-out-2',
    title: 'Những Mảnh Ghép Cảm Xúc 2',
    description:
      'Bước vào tuổi dậy thì, trung tâm điều khiển cảm xúc trong đầu cô bé Riley bất ngờ bị xáo trộn khi hàng loạt cảm xúc mới xuất hiện: Lo Âu, Ganh Tị, Xấu Hổ và Chán Nản. Vui Vẻ cùng các cảm xúc cũ phải tìm cách hòa hợp để giúp Riley trưởng thành.',
    genre: 'Hoạt hình · Gia đình',
    director: 'Kelsey Mann',
    cast: 'Amy Poehler, Maya Hawke, Kensington Tallman, Phyllis Smith, Ayo Edebiri',
    durationMinutes: 96,
    ageRating: 'P',
    posterPath: 'https://image.tmdb.org/t/p/w780/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=LEjhY15eCx0',
    status: 'SHOWING',
    tagline: 'MAKE ROOM FOR NEW EMOTIONS',
    displayOrder: 1,
  },
  {
    slug: 'deadpool-wolverine',
    title: 'Deadpool & Wolverine',
    description:
      'Khi thế giới thân yêu đứng trước nguy cơ bị xóa sổ bởi tổ chức TVA, Wade Wilson buộc phải thuyết phục một phiên bản Wolverine bất đắc dĩ cùng hợp tác trong chuyến phiêu lưu đa vũ trụ hỗn loạn, mãn nhãn và đậm chất châm biếm.',
    genre: 'Hành động · Hài',
    director: 'Shawn Levy',
    cast: 'Ryan Reynolds, Hugh Jackman, Emma Corrin, Matthew Macfadyen, Morena Baccarin',
    durationMinutes: 128,
    ageRating: 'T18',
    posterPath: 'https://image.tmdb.org/t/p/w780/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=73_1biulkYk',
    status: 'SHOWING',
    tagline: 'COME TOGETHER',
    displayOrder: 2,
  },
  {
    slug: 'oppenheimer',
    title: 'Oppenheimer',
    description:
      'Tác phẩm đoạt 7 giải Oscar tái hiện cuộc đời nhà vật lý lý thuyết J. Robert Oppenheimer — người đứng đầu Dự án Manhattan chế tạo quả bom nguyên tử đầu tiên trong lịch sử, cùng những giằng xé lương tâm và phiên điều trần chính trị nghẹt thở.',
    genre: 'Chính kịch · Tiểu sử',
    director: 'Christopher Nolan',
    cast: 'Cillian Murphy, Emily Blunt, Matt Damon, Robert Downey Jr., Florence Pugh',
    durationMinutes: 180,
    ageRating: 'T18',
    posterPath: 'https://image.tmdb.org/t/p/w780/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=uYPbbksJxIg',
    status: 'SHOWING',
    tagline: 'THE WORLD FOREVER CHANGES',
    displayOrder: 3,
  },
  {
    slug: 'spider-verse',
    title: 'Người Nhện: Du Hành Vũ Trụ Nhện',
    description:
      'Tái ngộ Gwen Stacy, chàng thiếu niên Miles Morales bị cuốn vào Đa Vũ Trụ nơi hội tụ hàng trăm Người Nhện tinh nhuệ. Khi các anh hùng bất đồng về cách đối phó mối đe dọa mới, Miles phải tự định nghĩa ý nghĩa thật sự của hai chữ anh hùng.',
    genre: 'Hoạt hình · Hành động',
    director: 'Joaquim Dos Santos, Kemp Powers, Justin K. Thompson',
    cast: 'Shameik Moore, Hailee Steinfeld, Oscar Isaac, Jake Johnson, Daniel Kaluuya',
    durationMinutes: 140,
    ageRating: 'K',
    posterPath: 'https://image.tmdb.org/t/p/w780/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=cqGjhVJWtEg',
    status: 'SHOWING',
    tagline: 'HOW YOU WEAR THE MASK',
    displayOrder: 4,
  },
  {
    slug: 'a-quiet-place',
    title: 'Vùng Đất Câm Lặng',
    description:
      'Trong thế giới hậu tận thế bị thống trị bởi những sinh vật mù nhưng có thính giác siêu nhạy, gia đình Abbott buộc phải sống trong im lặng tuyệt đối và giao tiếp bằng ngôn ngữ ký hiệu để sinh tồn qua từng khoảnh khắc nghẹt thở.',
    genre: 'Kinh dị · Giật gân',
    director: 'John Krasinski',
    cast: 'Emily Blunt, John Krasinski, Millicent Simmonds, Noah Jupe',
    durationMinutes: 90,
    ageRating: 'T16',
    posterPath: 'https://image.tmdb.org/t/p/w780/nAU74GmpUk7t5iklEp3bufwDq4n.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=WR7cc5t7tv8',
    status: 'SHOWING',
    tagline: 'IF THEY HEAR YOU, THEY HUNT YOU',
    displayOrder: 5,
  },
  {
    slug: 'parasite',
    title: 'Ký Sinh Trùng',
    description:
      'Gia đình ông Kim nghèo khó từng bước thâm nhập vào ngôi biệt thự xa hoa của gia đình doanh nhân họ Park thông qua những thân phận giả mạo. Chuỗi tình huống châm biếm sắc bén dần chuyển thành bi kịch bất ngờ khó đoán.',
    genre: 'Tâm lý · Bí ẩn',
    director: 'Bong Joon-ho',
    cast: 'Song Kang-ho, Lee Sun-kyun, Cho Yeo-jeong, Choi Woo-shik, Park So-dam',
    durationMinutes: 132,
    ageRating: 'T18',
    posterPath: 'https://image.tmdb.org/t/p/w780/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=5xH0HfJHsaY',
    status: 'SHOWING',
    tagline: 'ACT LIKE YOU OWN THE PLACE',
    displayOrder: 6,
  },
  {
    slug: 'godzilla-x-kong',
    title: 'Godzilla x Kong: Đế Chế Mới',
    description:
      'Hai titan hùng mạnh Godzilla và Kong phải tạm gác mối thù truyền kiếp để liên minh chống lại một thế lực khổng lồ cổ xưa ẩn sâu trong Trái Đất Rỗng, đe dọa sự tồn vong của cả loài người lẫn thế giới quái vật.',
    genre: 'Hành động · Phiêu lưu',
    director: 'Adam Wingard',
    cast: 'Rebecca Hall, Brian Tyree Henry, Dan Stevens, Kaylee Hottle',
    durationMinutes: 115,
    ageRating: 'T13',
    posterPath: 'https://image.tmdb.org/t/p/w780/z1p34vh7dEOnLDmyCrlUVLuoDzd.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=qqrpMRDuPfc',
    status: 'SHOWING',
    tagline: 'RISE TOGETHER OR FALL ALONE',
    displayOrder: 7,
  },
  {
    slug: 'interstellar',
    title: 'Hố Đen Tử Thần (Interstellar)',
    description:
      'Khi Trái Đất dần cạn kiệt nguồn sống, cựu phi công NASA Cooper rời xa các con để dẫn đầu đoàn thám hiểm vượt qua lỗ sâu ngoài không gian, tìm kiếm hành tinh mới cho nhân loại trong bản giao hưởng kỳ vĩ về tình cha con và thời gian.',
    genre: 'Khoa học viễn tưởng',
    director: 'Christopher Nolan',
    cast: 'Matthew McConaughey, Anne Hathaway, Jessica Chastain, Michael Caine',
    durationMinutes: 169,
    ageRating: 'T13',
    posterPath: 'https://image.tmdb.org/t/p/w780/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=zSWdZVtXT7E',
    status: 'UPCOMING',
    tagline: 'MANKIND WAS BORN ON EARTH',
    displayOrder: 8,
  },
  {
    slug: 'top-gun-maverick',
    title: 'Phi Công Siêu Đẳng Maverick',
    description:
      'Sau hơn 30 năm phục vụ trong Hải quân, đại úy Pete "Maverick" Mitchell trở lại học viện Top Gun để huấn luyện một nhóm phi công tinh nhuệ cho nhiệm vụ không kích bất khả thi, đồng thời đối diện bóng ma quá khứ.',
    genre: 'Hành động · Phiêu lưu',
    director: 'Joseph Kosinski',
    cast: 'Tom Cruise, Miles Teller, Jennifer Connelly, Jon Hamm, Glen Powell',
    durationMinutes: 130,
    ageRating: 'T13',
    posterPath: 'https://image.tmdb.org/t/p/w780/62HCnUTziyWcpDaBO2i1DX17ljH.jpg',
    trailerUrl: 'https://www.youtube.com/watch?v=giXco2jaZ_4',
    status: 'UPCOMING',
    tagline: 'FEEL THE NEED',
    displayOrder: 9,
  },
];

const SAMPLE_EVENTS = [
  {
    title: 'Thứ 4 Vui Vẻ · Đồng giá 65.000đ',
    description:
      'Áp dụng cho mọi suất chiếu 2D vào ngày thứ 4 hàng tuần tại toàn bộ hệ thống chi nhánh Cinema (Đà Nẵng, TP. Hồ Chí Minh, Hà Nội). Đặt vé trực tiếp trên ứng dụng để chọn chỗ đẹp sớm nhất.',
    imagePath: BANNER_IMAGES.theaterSeats,
  },
  {
    title: 'Ưu đãi Ghế Đôi Cuối Rạp · Tặng Combo Bắp Nước',
    description:
      'Đặt ghế đôi hàng cuối (Phòng 01) cho buổi hẹn tối nay và nhận ngay combo 1 bắp ngọt lớn + 2 nước khi xuất trình mã vé QR tại quầy.',
    imagePath: BANNER_IMAGES.popcornCombo,
  },
  {
    title: 'Tuần Lễ Bom Tấn · Chiếu Suất Đặc Biệt 2D & 3D',
    description:
      'Thưởng thức loạt bom tấn Dune 2, Deadpool & Wolverine, Oppenheimer, Spider-Verse với âm thanh sống động và nhiều khung giờ chiều – tối từ 14:00 đến 21:00.',
    imagePath: BANNER_IMAGES.blockbusterAudience,
  },
];

const SAMPLE_CINEMAS = [
  {
    slug: 'riverside',
    name: 'Cinema Riverside',
    address: '120 Bạch Đằng',
    ward: 'Phường Hải Châu',
    city: 'Đà Nẵng',
  },
  {
    slug: 'central',
    name: 'Cinema Central',
    address: '46 Nguyễn Văn Linh',
    ward: 'Phường Nam Dương',
    city: 'Đà Nẵng',
  },
  {
    slug: 'my-khe',
    name: 'Cinema Mỹ Khê',
    address: '210 Võ Nguyên Giáp',
    ward: 'Phường Phước Mỹ',
    city: 'Đà Nẵng',
  },
  {
    slug: 'saigon-center',
    name: 'Cinema Sài Gòn Center',
    address: '65 Lê Lợi',
    ward: 'Phường Bến Nghé',
    city: 'TP. Hồ Chí Minh',
  },
  {
    slug: 'thao-dien',
    name: 'Cinema Thảo Điền',
    address: '161 Võ Nguyên Giáp',
    ward: 'Phường Thảo Điền',
    city: 'TP. Hồ Chí Minh',
  },
  {
    slug: 'hoan-kiem',
    name: 'Cinema Hoàn Kiếm',
    address: '22 Lý Thường Kiệt',
    ward: 'Phường Phan Chu Trinh',
    city: 'Hà Nội',
  },
  {
    slug: 'cau-giay',
    name: 'Cinema Cầu Giấy',
    address: '302 Cầu Giấy',
    ward: 'Phường Dịch Vọng',
    city: 'Hà Nội',
  },
];

const SAMPLE_ACCOUNTS = [
  { email: 'customer@cinema.test', name: 'Minh Anh', roles: 'CUSTOMER' },
  { email: 'staff@cinema.test', name: 'Nhân viên Kiểm vé', roles: 'STAFF' },
  { email: 'admin@cinema.test', name: 'Quản trị Cinema', roles: 'ADMIN' },
];

const ROOM_SLOTS = {
  1: [
    { time: '14:00', format: '2D · Phụ đề', standardPrice: 85000, vipPrice: 180000 },
    { time: '18:30', format: '2D · Phụ đề', standardPrice: 95000, vipPrice: 200000 },
  ],
  2: [
    { time: '15:15', format: '2D · Lồng tiếng', standardPrice: 90000, vipPrice: 190000 },
    { time: '19:45', format: '3D · Phụ đề', standardPrice: 115000, vipPrice: 240000 },
  ],
  3: [
    { time: '16:30', format: '2D · Phụ đề', standardPrice: 90000, vipPrice: 190000 },
    { time: '21:00', format: '2D · Phụ đề', standardPrice: 95000, vipPrice: 200000 },
  ],
};

export async function seed(prisma, defaultPassword) {
  const password = defaultPassword || '123456';
  const passwordHash = await hashPassword(password);

  // 1. Tạo/cập nhật 7 chi nhánh rạp tại 3 tỉnh/thành (Đà Nẵng, TP. Hồ Chí Minh, Hà Nội) kèm Phường/Khu vực
  const cinemaList = [];
  for (const item of SAMPLE_CINEMAS) {
    const cinema = await prisma.cinema.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        address: item.address,
        ward: item.ward,
        city: item.city,
      },
      create: item,
    });
    cinemaList.push(cinema);
  }

  // 2. Tạo 3 tài khoản mẫu tương ứng 3 vai trò: CUSTOMER, STAFF, ADMIN
  for (const account of SAMPLE_ACCOUNTS) {
    const existing = await prisma.user.findUnique({ where: { email: account.email } });
    if (!existing) {
      await prisma.user.create({
        data: {
          email: account.email,
          name: account.name,
          passwordHash,
          roles: account.roles,
          emailVerifiedAt: new Date(),
          emailVerificationRequired: false,
        },
      });
    }
  }

  // 3. Dọn các phim văn mẫu cũ (xóa nếu chưa có đơn đặt vé, hoặc ẩn nếu đã có đơn cũ)
  for (const legacySlug of LEGACY_PLACEHOLDER_SLUGS) {
    const legacyMovie = await prisma.movie.findUnique({
      where: { slug: legacySlug },
      include: {
        showtimes: {
          include: {
            _count: { select: { orders: true, tickets: true } },
          },
        },
      },
    });
    if (!legacyMovie) continue;

    const hasOrders = legacyMovie.showtimes.some(
      (st) => st._count.orders > 0 || st._count.tickets > 0,
    );
    if (hasOrders) {
      await prisma.movie.update({
        where: { id: legacyMovie.id },
        data: { status: 'HIDDEN', displayOrder: 9999 },
      });
    } else {
      await prisma.showtime.deleteMany({ where: { movieId: legacyMovie.id } });
      await prisma.movie.delete({ where: { id: legacyMovie.id } });
    }
  }

  // 4. Tạo/cập nhật 10 phim thật (8 đang chiếu + 2 sắp chiếu)
  const showingMovies = [];
  for (const movieData of SAMPLE_MOVIES) {
    const movie = await prisma.movie.upsert({
      where: { slug: movieData.slug },
      update: {
        title: movieData.title,
        description: movieData.description,
        genre: movieData.genre,
        director: movieData.director,
        cast: movieData.cast,
        durationMinutes: movieData.durationMinutes,
        ageRating: movieData.ageRating,
        posterPath: movieData.posterPath,
        trailerUrl: movieData.trailerUrl,
        status: movieData.status,
        tagline: movieData.tagline,
        displayOrder: movieData.displayOrder,
      },
      create: movieData,
    });
    if (movie.status === 'SHOWING') {
      showingMovies.push(movie);
    }
  }

  // 5. Cập nhật banner sự kiện mẫu với ảnh sắc nét
  await prisma.cinemaEvent.deleteMany({});
  await prisma.cinemaEvent.createMany({ data: SAMPLE_EVENTS });

  // 6. Tạo phòng chiếu (Phòng 01 có hàng ghế đôi H1..H4) và suất chiếu đa dạng khung giờ cho 4 ngày tới
  for (let cinemaIndex = 0; cinemaIndex < cinemaList.length; cinemaIndex++) {
    const cinema = cinemaList[cinemaIndex];

    for (let roomIndex = 1; roomIndex <= 3; roomIndex++) {
      const roomName = 'Phòng ' + String(roomIndex).padStart(2, '0');
      let auditorium = await prisma.auditorium.findFirst({
        where: { cinemaId: cinema.id, name: roomName },
      });

      if (!auditorium) {
        auditorium = await prisma.auditorium.create({
          data: { cinemaId: cinema.id, name: roomName },
        });
      }

      const existingSeats = await prisma.seat.findMany({
        where: { auditoriumId: auditorium.id },
      });

      let roomSeats = existingSeats;
      if (existingSeats.length === 0) {
        const hasCoupleRow = roomIndex === 1;
        const seatsToCreate = [];
        for (const rowLabel of 'ABCDEFGH') {
          if (hasCoupleRow && rowLabel === 'H') {
            for (let coupleNumber = 1; coupleNumber <= 4; coupleNumber++) {
              seatsToCreate.push({
                auditoriumId: auditorium.id,
                rowLabel,
                seatNumber: coupleNumber,
                type: 'COUPLE',
              });
            }
          } else {
            for (let seatNumber = 1; seatNumber <= 8; seatNumber++) {
              seatsToCreate.push({
                auditoriumId: auditorium.id,
                rowLabel,
                seatNumber,
                type: 'STANDARD',
              });
            }
          }
        }
        await prisma.seat.createMany({ data: seatsToCreate });
        roomSeats = await prisma.seat.findMany({ where: { auditoriumId: auditorium.id } });
      }

      for (let dayOffset = 0; dayOffset <= 3; dayOffset++) {
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + dayOffset);
        const datePart = targetDate.toISOString().slice(0, 10);

        // Mỗi phòng chiếu 2 khung giờ cách nhau > 4 tiếng (không bao giờ trùng giờ kể cả phim 180 phút)
        const slots = ROOM_SLOTS[roomIndex];

        for (let slotIdx = 0; slotIdx < slots.length; slotIdx++) {
          const slot = slots[slotIdx];
          const startsAt = new Date(`${datePart}T${slot.time}:00+07:00`);
          if (startsAt <= new Date()) continue;

          const existingShowtime = await prisma.showtime.findFirst({
            where: { auditoriumId: auditorium.id, startsAt },
          });
          if (existingShowtime) continue;

          const movie =
            showingMovies[
              (cinemaIndex * 3 + roomIndex + dayOffset + slotIdx) % showingMovies.length
            ];
          const endsAt = new Date(startsAt.getTime() + movie.durationMinutes * 60 * 1000);
          const cleaningUntil = new Date(endsAt.getTime() + 15 * 60 * 1000);

          const showtime = await prisma.showtime.create({
            data: {
              movieId: movie.id,
              auditoriumId: auditorium.id,
              startsAt,
              endsAt,
              cleaningUntil,
              format: slot.format,
              standardPrice: slot.standardPrice,
              vipPrice: slot.vipPrice,
            },
          });

          await prisma.showtimeSeat.createMany({
            data: roomSeats.map((seat) => ({
              showtimeId: showtime.id,
              seatId: seat.id,
              price: seat.type === 'COUPLE' ? slot.vipPrice : slot.standardPrice,
              status: 'AVAILABLE',
            })),
          });
        }
      }
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const config = readConfig();
  const prisma = createDatabase(config.DATABASE_URL);
  try {
    await seed(prisma, process.env.SEED_PASSWORD);
    console.log(
      'Đã nạp dữ liệu mẫu thành công (7 rạp tại 3 tỉnh/thành, 10 phim thật TMDB + YouTube + Đạo diễn/Diễn viên, 3 sự kiện rạp thật, 3 tài khoản).',
    );
  } finally {
    await prisma.$disconnect();
  }
}
