import { connectDB, disconnectDB } from '../config/db.js';
import { seedCatalogue } from '../services/seedService.js';

try {
  await connectDB();
  await seedCatalogue();
  console.log('[seed] Completed successfully.');
} catch (err) {
  console.error('[seed] Failed:', err);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
