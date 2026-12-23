import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://localhost:5432/returnsmith',
  qubridApiKey: process.env.QUBRID_API_KEY ?? '',
  llmModel: process.env.LLM_MODEL ?? 'deepseek-v4.1-flash',
};
