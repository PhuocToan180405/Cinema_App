import { fileURLToPath } from 'node:url';
import { readConfig } from '../../apps/api/src/config.js';
import { createDatabase } from '../../apps/api/src/database.js';
import { hashPassword } from '../../apps/api/src/routes/auth.routes.js';

const CLOUDINARY_IMAGES = {
  desert: 'https://res.cloudinary.com/i0z0gsus/image/upload/v1798171700/cinema/nkzgtbzv4locsrwf9ll1.jpg',
  stars: 'https://res.cloudinary.com/i0z0gsus/image/upload/v1798171700/cinema/xqo0pnialjyxv7uac1iz.jpg',
  forest: 'https://res.cloudinary.com/i0z0gsus/image/upload/v1798171701/cinema/nb1pgj4nnlbmdy7q2odc.jpg',
  mountain: 'https://res.cloudinary.com/i0z0gsus/image/upload/v1798171702/cinema/vieljnl0b8hbqvdzc4tf.jpg',
  ocean: 'https://res.cloudinary.com/i0z0gsus/image/upload/v1798171703/cinema/eikqpkhih0qwq1lbizzd.jpg',
};

const SAMPLE_MOVIES = [
  {
    slug: 'sand',
    title: 'Miền cát',
    description:
      'Giữa miền đất bị lãng quên, một bản đồ cũ đưa hai người xa lạ vào hành trình tìm lại ánh sáng. Có những chuyến đi để tìm thấy chính mình.',
    genre: 'Phiêu lưu',
    durationMinutes: 138,
    ageRating: 'T13',
    posterPath: CLOUDINARY_IMAGES.desert,
    trailerUrl: 'https://www.youtube.com/watch?v=eRsGyueVLvQ',
    tagline: 'THE LAST LIGHT',
    displayOrder: 0,
  },
  {
    slug: 'stars',
    title: 'Chạm vào sao',
    description:
      'Một tín hiệu giữa những vì sao nối lại lời hứa từ nhiều năm trước. Hành trình vượt khoảng cách đưa con người trở về với những điều gần gũi nhất.',
    genre: 'Khoa học viễn tưởng',
    durationMinutes: 124,
    ageRating: 'T13',
    posterPath: CLOUDINARY_IMAGES.stars,
    trailerUrl: 'https://www.youtube.com/watch?v=R6MlUcmOul8',
    tagline: 'BEYOND THE QUIET SKY',
    displayOrder: 1,
  },
  {
    slug: 'forest',
    title: 'Phía sau rừng',
    description:
      'Một người trở lại ngôi làng bên rừng để tìm lời giải cho ký ức bị bỏ quên. Mỗi lối mòn dẫn đến một câu chuyện.',
    genre: 'Bí ẩn',
    durationMinutes: 112,
    ageRating: 'T16',
    posterPath: CLOUDINARY_IMAGES.forest,
    trailerUrl: 'https://www.youtube.com/watch?v=WhWc3b3KhnY',
    tagline: 'EVERY SILENCE HAS A STORY',
    displayOrder: 2,
  },
  {
    slug: 'green',
    title: 'Ngày xanh',
    description:
      'Chuyến đi đầu tiên của ba thế hệ trở thành một mùa hè đáng nhớ. Những cuộc gặp bất ngờ giúp cả nhà hiểu nhau hơn.',
    genre: 'Gia đình',
    durationMinutes: 103,
    ageRating: 'P',
    posterPath: CLOUDINARY_IMAGES.mountain,
    trailerUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    tagline: 'HOME IS A FEELING',
    displayOrder: 3,
  },
  {
    slug: 'ocean',
    title: 'Vượt đại dương',
    description:
      'Giữa đại dương rộng lớn, một đội thuyền nhỏ học cách tin tưởng nhau. Một câu chuyện về lòng can đảm và con đường trở về.',
    genre: 'Phiêu lưu',
    durationMinutes: 117,
    ageRating: 'T13',
    posterPath: CLOUDINARY_IMAGES.ocean,
    trailerUrl: 'https://www.youtube.com/watch?v=UXqq0ZvbOnk',
    tagline: 'FIND YOUR WAY HOME',
    displayOrder: 4,
  },
];

const SAMPLE_EVENTS = [
  {
    title: 'Thứ 4 Vui Vẻ · Đồng giá 65.000đ',
    description:
      'Áp dụng cho mọi suất chiếu 2D vào ngày thứ 4 hàng tuần tại tất cả chi nhánh Cinema. Đặt vé trực tiếp trên ứng dụng để chọn chỗ đẹp sớm nhất.',
    imagePath: CLOUDINARY_IMAGES.stars,
  },
  {
    title: 'Ưu đãi Ghế Đôi Cuối Rạp · Tặng bắp nước',
    description:
      'Đặt ghế đôi hàng cuối cho buổi hẹn tối nay và nhận ngay combo bắp ngọt + 2 nước khi xuất trình mã vé QR tại quầy.',
    imagePath: CLOUDINARY_IMAGES.ocean,
  },
  {
    title: 'Tuần Lễ Phim Phiêu Lưu · Chiếu suất đặc biệt',
    description:
      'Khám phá loạt phim phiêu lưu mới nhất với âm thanh sống động và nhiều suất chiếu khung giờ tối từ 18:00 đến 22:00.',
    imagePath: CLOUDINARY_IMAGES.forest,
  },
];

const SAMPLE_ACCOUNTS = [
  { email: 'customer@cinema.test', name: 'Minh Anh', roles: 'CUSTOMER' },
  { email: 'staff@cinema.test', name: 'Nhân viên Kiểm vé', roles: 'STAFF' },
  { email: 'admin@cinema.test', name: 'Quản trị Cinema', roles: 'ADMIN' },
];

export async function seed(prisma, defaultPassword) {
  const password = defaultPassword || '123456';
  const passwordHash = await hashPassword(password);

  // 1. Tạo 2 rạp mẫu
  const cinemaList = [];
  for (const item of [
    { slug: 'riverside', name: 'Cinema Riverside', address: '120 Bạch Đằng, Hải Châu', city: 'Đà Nẵng' },
    { slug: 'central', name: 'Cinema Central', address: '46 Nguyễn Văn Linh, Hải Châu', city: 'Đà Nẵng' },
  ]) {
    const cinema = await prisma.cinema.upsert({
      where: { slug: item.slug },
      update: {},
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

  // 3. Tạo 5 phim mẫu (dùng link Cloudinary & YouTube trailer thật)
  const movies = [];
  for (const movieData of SAMPLE_MOVIES) {
    const movie = await prisma.movie.upsert({
      where: { slug: movieData.slug },
      update: {},
      create: movieData,
    });
    movies.push(movie);
  }

  // 4. Nạp banner sự kiện mẫu nếu bảng đang trống
  const existingEventsCount = await prisma.cinemaEvent.count();
  if (existingEventsCount === 0) {
    await prisma.cinemaEvent.createMany({ data: SAMPLE_EVENTS });
  }

  // 5. Tạo phòng chiếu (Phòng 01 có hàng ghế đôi H1..H4) và suất chiếu cho 4 ngày tới
  for (const cinema of cinemaList) {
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

      for (let dayOffset = 1; dayOffset <= 4; dayOffset++) {
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + dayOffset);
        const datePart = targetDate.toISOString().slice(0, 10);
        const startsAt = new Date(`${datePart}T19:30:00+07:00`);

        const existingShowtime = await prisma.showtime.findFirst({
          where: { auditoriumId: auditorium.id, startsAt },
        });

        if (!existingShowtime) {
          const movie = movies[(roomIndex + dayOffset - 2) % movies.length];
          const endsAt = new Date(startsAt.getTime() + movie.durationMinutes * 60 * 1000);
          const cleaningUntil = new Date(endsAt.getTime() + 15 * 60 * 1000);

          const showtime = await prisma.showtime.create({
            data: {
              movieId: movie.id,
              auditoriumId: auditorium.id,
              startsAt,
              endsAt,
              cleaningUntil,
              standardPrice: 95000,
              vipPrice: 200000,
            },
          });

          await prisma.showtimeSeat.createMany({
            data: roomSeats.map((seat) => ({
              showtimeId: showtime.id,
              seatId: seat.id,
              price: seat.type === 'COUPLE' ? 200000 : 95000,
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
      'Đã nạp dữ liệu mẫu thành công (2 rạp, 5 phim Cloudinary + YouTube, 3 sự kiện, 3 tài khoản).',
    );
  } finally {
    await prisma.$disconnect();
  }
}
