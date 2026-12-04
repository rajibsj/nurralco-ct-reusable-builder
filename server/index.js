import express from 'express';
import 'dotenv/config';
import * as auth from './routes/auth/index.js';
import * as pdfexport from './routes/pdfexport/index.js';
import * as knowledgesearch from './routes/knowledgesearch/index.js';
import * as httpapiclient from './routes/httpapiclient/index.js';

const app = express();
app.use(express.json());
const port = Number(process.env.PORT || 4000);

async function main() {
  await auth.init?.();
  await pdfexport.init?.();
  await knowledgesearch.init?.();
  await httpapiclient.init?.();
  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.listen(port, () => console.log(`Server listening on http://localhost:${port}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
