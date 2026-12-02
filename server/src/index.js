import 'dotenv/config';
import { getSupabase } from './config/supabase.js';
import { seedInitialData } from './utils/seed.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 5001);

async function startServer() {
  try {
    getSupabase();
    await seedInitialData();
    console.log(`[DB] Connected to Supabase (${process.env.SUPABASE_URL})`);

    const app = createApp();
    app.listen(PORT, () => {
      console.log(`[WIGO SOCIETY] API server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[WIGO SOCIETY] Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
