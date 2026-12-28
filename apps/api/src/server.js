import { readConfig } from './config.js';
import { createDatabase } from './database.js';
import { createApplication } from './app.js';

const config = readConfig();
const prisma = createDatabase(config.DATABASE_URL);
const application = createApplication({ prisma, config });

application.server.listen(config.PORT, config.HOST, () => {
  console.log(`Cinema API đang chạy tại: http://${config.HOST}:${config.PORT}`);
});

// Đóng kết nối gọn gàng khi nhấn Ctrl+C
let isStopping = false;
async function shutdown() {
  if (isStopping) return;
  isStopping = true;
  await application.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
