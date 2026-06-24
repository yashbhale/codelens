import { Request, Response } from 'express';
import { pool } from '../config/db';
import { uploadDir } from '../config/upload';
import { chunkFileContent } from '../services/chunker';
import { performChunking, performEmbedding, processGithubImport, processZipUpload } from '../services/repository.service';
import { checkOllamaConnection, processEmbeddingBatch } from '../services/embedder';
import { redisClient } from '../config/redis';
import path from 'path';

export const importRepository = async (req: Request, res: Response) => {
  const { githubUrl } = req.body;
  if (!githubUrl || typeof githubUrl !== 'string' || !githubUrl.startsWith('https://github.com/')) {
    return res.status(400).json({ error: 'Invalid or unsupported GitHub URL. Only public github.com repositories are supported.' });
  }

  const urlParts = githubUrl.replace(/\/$/, '').split('/');
  const repoName = urlParts[urlParts.length - 1];

  try {
    const result = await pool.query(
      `INSERT INTO repositories (name, status) VALUES ($1, $2) RETURNING id, status`,
      [repoName, 'pending']
    );
    const repo = result.rows[0];

    res.status(202).json({ id: repo.id, status: repo.status });

    const extractPath = path.join(uploadDir, repo.id);
    
    // Background processing
    processGithubImport(repo.id, githubUrl, extractPath);
    
  } catch (dbError) {
    console.error('Database error:', dbError);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to insert repository record' });
    }
  }
};

export const uploadRepository = async (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const repoName = req.file.originalname.replace('.zip', '');

  try {
    const result = await pool.query(
      `INSERT INTO repositories (name, status) VALUES ($1, $2) RETURNING id, status`,
      [repoName, 'pending']
    );
    const repo = result.rows[0];

    res.status(202).json({ id: repo.id, status: repo.status });

    const zipPath = req.file.path;
    const extractPath = path.join(uploadDir, repo.id);

    // Background processing
    processZipUpload(repo.id, zipPath, extractPath);

  } catch (dbError) {
    console.error('Database error:', dbError);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to insert repository record' });
    }
  }
};

export const getRepositories = async (req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT * FROM repositories ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
};

export const getRepositoryFiles = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT id, repository_id, file_path, file_size, programming_language, created_at FROM repository_files WHERE repository_id = $1 ORDER BY file_path ASC',
      [id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
};

export const getRepositoryStats = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const cacheKey = `repo-stats:${id}`;

    if (redisClient.isOpen) {
      const cachedStats = await redisClient.get(cacheKey);
      if (cachedStats) {
        console.log(`Cache HIT: ${cacheKey}`);
        return res.json(JSON.parse(cachedStats));
      }
      console.log(`Cache MISS: ${cacheKey}`);
    }

    const result = await pool.query(
      `SELECT programming_language, COUNT(*) as count 
       FROM repository_files 
       WHERE repository_id = $1 
       GROUP BY programming_language`,
      [id]
    );
    
    let totalFiles = 0;
    const stats: Record<string, number> = {};
    
    result.rows.forEach(row => {
      const count = parseInt(row.count, 10);
      stats[row.programming_language] = count;
      totalFiles += count;
    });
    
    const statsResponse = {
      totalFiles,
      ...stats
    };

    if (redisClient.isOpen) {
      await redisClient.setEx(cacheKey, 300, JSON.stringify(statsResponse));
    }
    
    res.json(statsResponse);
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
};

export const chunkRepository = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const repoRes = await pool.query('SELECT id FROM repositories WHERE id = $1', [id]);
    if (repoRes.rows.length === 0) {
      return res.status(404).json({ error: 'Repository not found' });
    }

    await pool.query('DELETE FROM code_chunks WHERE repository_id = $1', [id]);

    const result = await performChunking(id);

    res.json({ message: 'Chunking completed', totalFiles: result.totalFiles, totalChunks: result.totalChunks });
  } catch (error) {
    console.error('Chunking error:', error);
    res.status(500).json({ error: 'Database error during chunking' });
  }
};

export const previewChunks = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const fileRes = await pool.query('SELECT file_path, content FROM repository_files WHERE repository_id = $1 AND content IS NOT NULL LIMIT 1', [id]);
    
    if (fileRes.rows.length === 0) {
      return res.json({ message: 'No files available for preview' });
    }
    
    const file = fileRes.rows[0];
    const chunks = chunkFileContent(file.content);
    
    res.json({
      file_path: file.file_path,
      total_lines: file.content.split('\\n').length,
      chunks_preview: chunks.map(c => ({
        chunk_index: c.chunk_index,
        line_start: c.line_start,
        line_end: c.line_end,
        preview_content: c.content.substring(0, 100) + '...'
      }))
    });
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
};

export const getRepositoryChunks = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT id, file_id, file_path, chunk_index, line_start, line_end, created_at FROM code_chunks WHERE repository_id = $1 ORDER BY file_path ASC, chunk_index ASC',
      [id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
};

export const getChunkStats = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const fileRes = await pool.query('SELECT COUNT(*) FROM repository_files WHERE repository_id = $1', [id]);
    const totalFiles = parseInt(fileRes.rows[0].count, 10);
    
    const chunkRes = await pool.query(
      'SELECT COUNT(*) as total_chunks, AVG(LENGTH(content)) as avg_size FROM code_chunks WHERE repository_id = $1', 
      [id]
    );
    
    const totalChunks = parseInt(chunkRes.rows[0].total_chunks, 10);
    const averageChunkSize = Math.round(parseFloat(chunkRes.rows[0].avg_size) || 0);

    res.json({
      totalFiles,
      totalChunks,
      averageChunkSize
    });
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
};

export const previewEmbeddings = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    try {
      await checkOllamaConnection();
    } catch (ollamaErr: any) {
      return res.status(503).json({ error: ollamaErr.message || 'Ollama is unavailable' });
    }

    const chunkRes = await pool.query(
      "SELECT id, content FROM code_chunks WHERE repository_id = $1 AND (embedding_status = 'pending' OR embedding_status IS NULL) LIMIT 1",
      [id]
    );

    if (chunkRes.rows.length === 0) {
      return res.json({ message: 'No pending chunks available to preview embedding' });
    }

    const chunk = chunkRes.rows[0];
    const embedded = await processEmbeddingBatch([{ id: chunk.id, content: chunk.content }]);

    res.json({
      chunk_id: chunk.id,
      model: embedded[0].model,
      embedding_length: embedded[0].embedding.length,
      embedding_preview: embedded[0].embedding.slice(0, 5),
    });
  } catch (error) {
    console.error('Embed preview error:', error);
    res.status(500).json({ error: 'Database or API error during embed preview' });
  }
};

export const embedRepository = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    try {
      await checkOllamaConnection();
    } catch (ollamaErr: any) {
      return res.status(503).json({ error: ollamaErr.message || 'Ollama is unavailable' });
    }

    const repoRes = await pool.query('SELECT id FROM repositories WHERE id = $1', [id]);
    if (repoRes.rows.length === 0) {
      return res.status(404).json({ error: 'Repository not found' });
    }

    res.status(202).json({ message: 'Embedding process started in background' });

    (async () => {
      console.log(`Starting embedding for repository ${id}...`);
      await performEmbedding(id);
      console.log(`Finished embedding for repository ${id}.`);
    })();

  } catch (error) {
    console.error('Embedding startup error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to start embedding process' });
    }
  }
};

export const getEmbeddingStats = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const statsRes = await pool.query(
      `SELECT 
         COUNT(*) as total_chunks,
         SUM(CASE WHEN embedding_status = 'completed' THEN 1 ELSE 0 END) as embedded_chunks,
         SUM(CASE WHEN embedding_status = 'pending' OR embedding_status IS NULL THEN 1 ELSE 0 END) as remaining_chunks,
         SUM(CASE WHEN embedding_status = 'failed' THEN 1 ELSE 0 END) as failed_chunks
       FROM code_chunks 
       WHERE repository_id = $1`,
      [id]
    );
    
    const row = statsRes.rows[0];
    
    res.json({
      totalChunks: parseInt(row.total_chunks, 10) || 0,
      embeddedChunks: parseInt(row.embedded_chunks, 10) || 0,
      remainingChunks: parseInt(row.remaining_chunks, 10) || 0,
      failedChunks: parseInt(row.failed_chunks, 10) || 0
    });
  } catch (error) {
    console.error('Embedding stats error:', error);
    res.status(500).json({ error: 'Database error' });
  }
};
