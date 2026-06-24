import { Request, Response } from 'express';
import { pool } from '../config/db';
import { checkOllamaConnection, generateQueryEmbedding } from '../services/embedder';

export const search = async (req: Request, res: Response) => {
  const startTime = Date.now();
  try {
    const { repositoryId, query, topK = 5 } = req.body;

    if (!repositoryId || !query) {
      return res.status(400).json({ error: 'Missing repositoryId or query' });
    }

    try {
      await checkOllamaConnection();
    } catch (ollamaErr: any) {
      return res.status(503).json({ error: ollamaErr.message || 'Ollama is unavailable' });
    }

    const queryEmbedding = await generateQueryEmbedding(query);
    const vectorString = `[${queryEmbedding.join(',')}]`;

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

    const retrievalTimeMs = Date.now() - startTime;

    res.json({
      query,
      retrievalTimeMs,
      results: searchRes.rows
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Database or API error during search' });
  }
};

export const searchDebug = async (req: Request, res: Response) => {
  const startTime = Date.now();
  try {
    const { repositoryId, query, topK = 5 } = req.body;

    if (!repositoryId || !query) {
      return res.status(400).json({ error: 'Missing repositoryId or query' });
    }

    try {
      await checkOllamaConnection();
    } catch (ollamaErr: any) {
      return res.status(503).json({ error: ollamaErr.message || 'Ollama is unavailable' });
    }

    const queryEmbedding = await generateQueryEmbedding(query);
    const vectorString = `[${queryEmbedding.join(',')}]`;

    const searchRes = await pool.query(
      `SELECT 
         id as "chunkId",
         file_path as "filePath",
         chunk_index as "chunkIndex",
         line_start as "lineStart",
         line_end as "lineEnd",
         1 - (embedding <=> $1) as similarity
       FROM code_chunks
       WHERE repository_id = $2 AND embedding IS NOT NULL
       ORDER BY embedding <=> $1
       LIMIT $3`,
      [vectorString, repositoryId, topK]
    );

    const retrievalTimeMs = Date.now() - startTime;

    res.json({
      query,
      retrievalTimeMs,
      vectorLength: queryEmbedding.length,
      queryVectorPreview: queryEmbedding.slice(0, 5),
      results: searchRes.rows
    });
  } catch (error) {
    console.error('Search debug error:', error);
    res.status(500).json({ error: 'Database or API error during search debug' });
  }
};
