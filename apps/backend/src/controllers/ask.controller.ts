import { Request, Response } from 'express';
import { pool } from '../config/db';
import { checkGeminiConnection, generateAnswer } from '../services/generator';
import { checkOllamaConnection, generateQueryEmbedding } from '../services/embedder';
import { redisClient, createQuestionHash } from '../config/redis';

async function performAskWorkflow(repositoryId: string, question: string, similarityThreshold: number, isDebug: boolean, t0: number) {
  const topK = 10;
  const questionHash = createQuestionHash(question);
  const askCacheKey = `ask:${repositoryId}:${questionHash}`;

  if (redisClient.isOpen) {
    const cachedAsk = await redisClient.get(askCacheKey);
    if (cachedAsk) {
      console.log(`Cache HIT: ${askCacheKey}`);
      const parsed = JSON.parse(cachedAsk);
      return {
        response: {
          ...parsed,
          cacheHit: true,
          cacheType: "answer"
        }
      };
    }
    console.log(`Cache MISS: ${askCacheKey}`);
  }

  const provider = process.env.GENERATION_PROVIDER || 'ollama';
  if (provider === 'gemini') {
    await checkGeminiConnection();
  }

  let queryEmbedding: number[];
  const embeddingCacheKey = `embedding:${questionHash}`;
  
  if (redisClient.isOpen) {
    const cachedEmbedding = await redisClient.get(embeddingCacheKey);
    if (cachedEmbedding) {
      console.log(`Cache HIT: ${embeddingCacheKey}`);
      queryEmbedding = JSON.parse(cachedEmbedding);
    } else {
      console.log(`Cache MISS: ${embeddingCacheKey}`);
      queryEmbedding = await generateQueryEmbedding(question);
      await redisClient.setEx(embeddingCacheKey, 604800, JSON.stringify(queryEmbedding));
    }
  } else {
    queryEmbedding = await generateQueryEmbedding(question);
  }

  const vectorString = `[${queryEmbedding.join(',')}]`;

  let searchResRows;
  const retrievalCacheKey = `retrieval:${repositoryId}:${questionHash}`;

  if (redisClient.isOpen) {
    const cachedRetrieval = await redisClient.get(retrievalCacheKey);
    if (cachedRetrieval) {
      console.log(`Cache HIT: ${retrievalCacheKey}`);
      searchResRows = JSON.parse(cachedRetrieval);
    } else {
      console.log(`Cache MISS: ${retrievalCacheKey}`);
      const searchRes = await pool.query(
        `SELECT 
           id as "chunkId",
           file_path as "filePath",
           chunk_index as "chunkIndex",
           content,
           line_start as "lineStart",
           line_end as "lineEnd",
           1 - (embedding <=> $1) as similarity
         FROM code_chunks
         WHERE repository_id = $2 AND embedding IS NOT NULL
         ORDER BY embedding <=> $1
         LIMIT $3`,
        [vectorString, repositoryId, topK]
      );
      searchResRows = searchRes.rows;
      await redisClient.setEx(retrievalCacheKey, 3600, JSON.stringify(searchResRows));
    }
  } else {
    const searchRes = await pool.query(
      `SELECT 
         id as "chunkId",
         file_path as "filePath",
         chunk_index as "chunkIndex",
         content,
         line_start as "lineStart",
         line_end as "lineEnd",
         1 - (embedding <=> $1) as similarity
       FROM code_chunks
       WHERE repository_id = $2 AND embedding IS NOT NULL
       ORDER BY embedding <=> $1
       LIMIT $3`,
      [vectorString, repositoryId, topK]
    );
    searchResRows = searchRes.rows;
  }

  const retrievalTimeMs = Date.now() - t0;
  
  const relevantChunks = searchResRows
    .filter((r: any) => r.similarity >= similarityThreshold)
    .sort((a: any, b: any) => b.similarity - a.similarity);

  const top3Chunks = relevantChunks.slice(0, 3);

  if (top3Chunks.length === 0) {
    const emptyResponse: any = {
      answer: 'I could not find relevant information in this repository.',
      sources: [],
      retrievalTimeMs,
      generationTimeMs: 0
    };
    if (isDebug) {
      emptyResponse.retrievedChunks = searchResRows;
    }
    return { response: emptyResponse };
  }

  const contextLines = top3Chunks.map((r: any) => `--- ${r.filePath} (lines ${r.lineStart}-${r.lineEnd}) ---\n${r.content}`);
  const contextString = contextLines.join('\n\n');

  const t1 = Date.now();
  const genResult = await generateAnswer(question, contextString);
  const generationTimeMs = Date.now() - t1;

  let citationStr = '\n\nSources:\n';
  const sources = top3Chunks.map((r: any) => {
    citationStr += `* ${r.filePath} (lines ${r.lineStart}-${r.lineEnd})\n`;
    return {
      filePath: r.filePath,
      lineStart: r.lineStart,
      lineEnd: r.lineEnd
    };
  });

  const finalResponse: any = {
    answer: genResult.answer + citationStr,
    sources,
    retrievalTimeMs,
    generationTimeMs
  };

  if (isDebug) {
    finalResponse.retrievedChunks = searchResRows;
    finalResponse.promptSent = genResult.promptSent;
    finalResponse.modelName = genResult.modelName;
    finalResponse.tokenUsage = genResult.tokenUsage;
    finalResponse.provider = genResult.provider;
    finalResponse.retrievedChunksCount = searchResRows.length;
    finalResponse.totalContextCharacters = contextString.length;
    finalResponse.totalContextTokensEstimate = Math.ceil(contextString.length / 4);
    finalResponse.similarityScores = searchResRows.map((r: any) => r.similarity);
  }

  if (redisClient.isOpen) {
    await redisClient.setEx(askCacheKey, 86400, JSON.stringify(finalResponse));
  }

  return {
    response: {
      ...finalResponse,
      cacheHit: false
    }
  };
}

export const askQuestion = async (req: Request, res: Response) => {
  const t0 = Date.now();
  try {
    const { repositoryId, question, similarityThreshold = 0.5 } = req.body;
    if (!repositoryId || !question) {
      return res.status(400).json({ error: 'Missing repositoryId or question' });
    }
    const result = await performAskWorkflow(repositoryId, question, similarityThreshold, false, t0);
    res.json(result.response);
  } catch (error: any) {
    console.error('Ask error:', error);
    if (error.message === 'GEMINI_API_KEY is not set in environment variables. Gemini generation will be unavailable.') {
      return res.status(503).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error generating answer' });
  }
};

export const askQuestionDebug = async (req: Request, res: Response) => {
  const t0 = Date.now();
  try {
    const { repositoryId, question, similarityThreshold = 0.5 } = req.body;
    if (!repositoryId || !question) {
      return res.status(400).json({ error: 'Missing repositoryId or question' });
    }
    const result = await performAskWorkflow(repositoryId, question, similarityThreshold, true, t0);
    res.json(result.response);
  } catch (error: any) {
    console.error('Ask debug error:', error);
    if (error.message === 'GEMINI_API_KEY is not set in environment variables. Gemini generation will be unavailable.') {
      return res.status(503).json({ error: error.message });
    }
    res.status(500).json({ error: 'Error generating debug answer' });
  }
};

export const getGeminiModels = async (req: Request, res: Response) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'GEMINI_API_KEY is not configured' });
    }
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    if (!response.ok) {
      return res.status(response.status).json({ error: await response.text() });
    }
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Error fetching Gemini models:', error);
    res.status(500).json({ error: 'Failed to fetch models' });
  }
};
