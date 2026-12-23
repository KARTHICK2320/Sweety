import 'dotenv/config';
import createApp from './app.js';

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET must be set before starting the server.');
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL must be set before starting the server.');

const port = Number(process.env.PORT || 3000);
const app = createApp();
app.listen(port, () => {
  console.log(`Sweety API listening on port ${port}`);
});
