import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { checkOllamaConnection } from './services/embedder';
import { checkGeminiConnection } from './services/generator';
import { connectRedis } from './config/redis';
import { initDb } from './config/db';
import repositoryRoutes from './routes/repository.routes';
import searchRoutes from './routes/search.routes';
import askRoutes from './routes/ask.routes';
import analyticsRoutes from './routes/analytics.routes';
import { getGeminiModels } from './controllers/ask.controller';

dotenv.config();

const app = express();
const port = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Initialize database schema if missing
initDb();

// Mount Routes
app.use('/api/v1/repositories', repositoryRoutes);
app.use('/api/v1/search', searchRoutes);
app.use('/api/v1/ask', askRoutes);
app.use('/api/v1/cache', analyticsRoutes);

// Additional endpoints
app.get('/api/v1/gemini/models', getGeminiModels);

async function startServer() {
  const provider = process.env.GENERATION_PROVIDER || 'ollama';
  const modelName = provider === 'ollama' ? (process.env.OLLAMA_GENERATION_MODEL || 'llama3.2:1b') : 'gemini';

  try {
    await checkOllamaConnection();
    console.log('Successfully connected to Ollama.');
  } catch (err: any) {
    console.warn('Startup Warning (Ollama): ' + err.message);
  }
  
  if (provider === 'gemini') {
    try {
      await checkGeminiConnection();
      console.log('Successfully connected to Gemini API.');
    } catch (err: any) {
      console.warn('Startup Warning (Gemini): ' + err.message);
    }
  } else {
    console.log('Skipping Gemini connection check (provider is set to ollama).');
  }

  try {
    await connectRedis();
  } catch (err: any) {
    console.warn('Startup Warning (Redis): ' + err.message);
  }

  console.log(`Using generation provider: ${provider}`);
  console.log(`Model: ${modelName}`);

  app.listen(port, () => {
    console.log(`Backend server running on port ${port}`);
  });
}

startServer();
