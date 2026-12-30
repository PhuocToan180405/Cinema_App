import { readConfig } from './config.js';
import { createDatabase } from './database.js';
import { createApplication } from './app.js';

const config = readConfig();
const prisma = createDatabase(config.DATABASE_URL);
const application = createApplication({ prisma, config });

application.server.listen(config.PORT, config.HOST, () => {
  console.log(`Cinema API đang chạy tại: http://${config.HOST}:${config.PORT}`);
});
