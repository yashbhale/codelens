import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://codelens_user:codelens_secure_password@localhost:5432/codelens_db',
});

// Initialize database schema if missing
export async function initDb() {
  try {
    await pool.query(`
      ALTER TABLE repositories ADD COLUMN IF NOT EXISTS file_count INTEGER DEFAULT 0;
      
      CREATE TABLE IF NOT EXISTS repository_files (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          repository_id UUID REFERENCES repositories(id) ON DELETE CASCADE,
          file_path TEXT NOT NULL,
          file_size INTEGER NOT NULL,
          programming_language VARCHAR(50) NOT NULL,
          content TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS code_chunks (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          repository_id UUID REFERENCES repositories(id) ON DELETE CASCADE,
          file_id UUID REFERENCES repository_files(id) ON DELETE CASCADE,
          file_path TEXT NOT NULL,
          chunk_index INTEGER NOT NULL,
          content TEXT NOT NULL,
          line_start INTEGER NOT NULL,
          line_end INTEGER NOT NULL,
          embedding vector(768),
          embedding_status VARCHAR(50) DEFAULT 'pending',
          embedding_model VARCHAR(255),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE code_chunks ADD COLUMN IF NOT EXISTS embedding vector(768);
      ALTER TABLE code_chunks ADD COLUMN IF NOT EXISTS embedding_status VARCHAR(50) DEFAULT 'pending';
      ALTER TABLE code_chunks ADD COLUMN IF NOT EXISTS embedding_model VARCHAR(255);
      
      CREATE INDEX IF NOT EXISTS code_chunks_embedding_idx ON code_chunks USING hnsw (embedding vector_cosine_ops);
    `);
    console.log('Database schema ensured.');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
}
