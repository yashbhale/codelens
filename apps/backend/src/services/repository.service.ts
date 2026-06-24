import { pool } from '../config/db';
import { chunkFileContent } from './chunker';
import { checkOllamaConnection, processEmbeddingBatch, EMBEDDING_BATCH_SIZE } from './embedder';
import { scanRepository } from './scanner';
import fs from 'fs';
import path from 'path';
import unzipper from 'unzipper';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function processGithubImport(repoId: string, githubUrl: string, extractPath: string) {
  try {
    console.log(`Cloning ${githubUrl} into ${extractPath}...`);
    await execAsync(`git clone --depth 1 ${githubUrl} ${extractPath}`);
    
    fs.rmSync(path.join(extractPath, '.git'), { recursive: true, force: true });

    const scannedFiles = await scanRepository(extractPath);
    
    const totalSize = scannedFiles.reduce((acc, f) => acc + f.file_size, 0);
    if (totalSize > 100 * 1024 * 1024) {
      throw new Error('Repository exceeds 100MB limit');
    }
    if (scannedFiles.length > 10000) {
      throw new Error('Repository exceeds 10,000 files limit');
    }

    let successfulInserts = 0;
    for (const file of scannedFiles) {
      try {
        await pool.query(
          `INSERT INTO repository_files (repository_id, file_path, file_size, programming_language, content)
           VALUES ($1, $2, $3, $4, $5)`,
          [repoId, file.file_path, file.file_size, file.programming_language, file.content]
        );
        successfulInserts++;
      } catch (insertErr) {
        console.error(`Failed to insert file ${file.file_path}:`, insertErr);
      }
    }

    await pool.query(
      `UPDATE repositories SET status = $1, file_count = $2 WHERE id = $3`,
      ['completed', successfulInserts, repoId]
    );

    console.log(`Repository ${repoId} cloned and scanned successfully (${successfulInserts} files).`);

    try {
      console.log('Chunking started');
      await pool.query('DELETE FROM code_chunks WHERE repository_id = $1', [repoId]);
      await performChunking(repoId);
      console.log('Chunking completed');
      
      console.log('Embedding started');
      await performEmbedding(repoId);
      console.log('Embedding completed');
    } catch (autoErr) {
      console.error('Error during automatic chunking/embedding:', autoErr);
    }
  } catch (err) {
    console.error('Import error:', err);
    await pool.query(
      `UPDATE repositories SET status = $1, error_message = $2 WHERE id = $3`,
      ['failed', String(err), repoId]
    );
  }
}

export async function processZipUpload(repoId: string, zipPath: string, extractPath: string) {
  try {
    await fs.createReadStream(zipPath)
      .pipe(unzipper.Extract({ path: extractPath }))
      .promise();

    const scannedFiles = await scanRepository(extractPath);
    
    let successfulInserts = 0;
    for (const file of scannedFiles) {
      try {
        await pool.query(
          `INSERT INTO repository_files (repository_id, file_path, file_size, programming_language, content)
           VALUES ($1, $2, $3, $4, $5)`,
          [repoId, file.file_path, file.file_size, file.programming_language, file.content]
        );
        successfulInserts++;
      } catch (insertErr) {
        console.error(`Failed to insert file ${file.file_path} into database:`, insertErr);
      }
    }

    await pool.query(
      `UPDATE repositories SET status = $1, file_count = $2 WHERE id = $3`,
      ['completed', successfulInserts, repoId]
    );
    
    console.log(`Repository ${repoId} extracted and scanned successfully (${successfulInserts} files).`);

    try {
      console.log('Chunking started');
      await pool.query('DELETE FROM code_chunks WHERE repository_id = $1', [repoId]);
      await performChunking(repoId);
      console.log('Chunking completed');
      
      console.log('Embedding started');
      await performEmbedding(repoId);
      console.log('Embedding completed');
    } catch (autoErr) {
      console.error('Error during automatic chunking/embedding:', autoErr);
    }
  } catch (extractError) {
    console.error('Extraction error:', extractError);
    await pool.query(
      `UPDATE repositories SET status = $1, error_message = $2 WHERE id = $3`,
      ['failed', String(extractError), repoId]
    );
  }
}

export async function performChunking(id: string) {
  const filesRes = await pool.query('SELECT id, file_path, content FROM repository_files WHERE repository_id = $1', [id]);
  const files = filesRes.rows;
  
  let totalChunks = 0;

  for (const file of files) {
    if (!file.content) continue;
    
    const chunks = chunkFileContent(file.content);
    
    for (const chunk of chunks) {
      try {
        await pool.query(
          `INSERT INTO code_chunks (repository_id, file_id, file_path, chunk_index, content, line_start, line_end)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [id, file.id, file.file_path, chunk.chunk_index, chunk.content, chunk.line_start, chunk.line_end]
        );
        totalChunks++;
      } catch (err) {
        console.error(`Failed to insert chunk for file ${file.file_path}:`, err);
      }
    }
  }
  return { totalFiles: files.length, totalChunks };
}

export async function performEmbedding(id: string) {
  try {
    try {
      await checkOllamaConnection();
    } catch (connectionError: any) {
      console.warn(`Embedding service unavailable for repository ${id}. Leaving chunks as pending. Error: ${connectionError.message}`);
      return;
    }

    const chunkRes = await pool.query(
      "SELECT id, content FROM code_chunks WHERE repository_id = $1 AND (embedding_status = 'pending' OR embedding_status IS NULL)",
      [id]
    );
    const chunks = chunkRes.rows;
    
    for (let i = 0; i < chunks.length; i += EMBEDDING_BATCH_SIZE) {
      const batch = chunks.slice(i, i + EMBEDDING_BATCH_SIZE);
      
      try {
        const embeddedBatch = await processEmbeddingBatch(batch);
        
        // Save batch to DB
        for (const embedded of embeddedBatch) {
          const vectorString = `[${embedded.embedding.join(',')}]`;
          await pool.query(
            `UPDATE code_chunks SET embedding = $1, embedding_status = 'completed', embedding_model = $2 WHERE id = $3`,
            [vectorString, embedded.model, embedded.id]
          );
        }
      } catch (batchErr) {
        console.error(`Failed to process embedding batch starting at index ${i}:`, batchErr);
        // Mark batch as failed
        for (const chunk of batch) {
           await pool.query(
             `UPDATE code_chunks SET embedding_status = 'failed' WHERE id = $1`,
             [chunk.id]
           );
        }
      }
    }
  } catch (bgErr) {
    console.error(`Background embedding error for repository ${id}:`, bgErr);
  }
}
