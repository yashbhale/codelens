import fs from 'fs';
import path from 'path';

export interface ScannedFile {
  file_path: string;
  file_size: number;
  programming_language: string;
  content: string;
}

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.github']);
const SUPPORTED_EXTENSIONS = new Set([
  '.js', '.ts', '.jsx', '.tsx', '.json', '.md',
  '.html', '.css', '.scss', '.yml', '.yaml'
]);

function getLanguageFromFilename(filename: string): string {
  if (filename === '.env.example' || filename.endsWith('.env.example')) {
    return 'env';
  }
  
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case '.js':
    case '.jsx':
      return 'javascript';
    case '.ts':
    case '.tsx':
      return 'typescript';
    case '.json':
      return 'json';
    case '.md':
      return 'markdown';
    case '.html':
      return 'html';
    case '.css':
      return 'css';
    case '.scss':
      return 'scss';
    case '.yml':
    case '.yaml':
      return 'yaml';
    default:
      return 'unknown';
  }
}

function isSupportedFile(filename: string): boolean {
  if (filename === '.env.example' || filename.endsWith('.env.example')) {
    return true;
  }
  const ext = path.extname(filename).toLowerCase();
  return SUPPORTED_EXTENSIONS.has(ext);
}

async function isBinaryFile(filePath: string): Promise<boolean> {
  const CHUNK_SIZE = 512;
  const buffer = Buffer.alloc(CHUNK_SIZE);
  let fd;
  try {
    fd = await fs.promises.open(filePath, 'r');
    const { bytesRead } = await fd.read(buffer, 0, CHUNK_SIZE, 0);
    for (let i = 0; i < bytesRead; i++) {
      if (buffer[i] === 0x00) {
        return true;
      }
    }
    return false;
  } catch (error) {
    console.error(`Failed to read file for binary check: ${filePath}`, error);
    return true; // Skip if we can't read it
  } finally {
    if (fd) {
      await fd.close();
    }
  }
}

export async function scanRepository(baseDir: string): Promise<ScannedFile[]> {
  const files: ScannedFile[] = [];

  async function walk(dir: string, relativePath: string = '') {
    const entries = await fs.promises.readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
      if (IGNORED_DIRS.has(entry.name)) {
        continue;
      }

      const fullPath = path.join(dir, entry.name);
      const entryRelativePath = path.join(relativePath, entry.name).replace(/\\/g, '/');

      if (entry.isDirectory()) {
        try {
          await walk(fullPath, entryRelativePath);
        } catch (dirErr) {
          console.error(`Error walking directory ${fullPath}:`, dirErr);
        }
      } else if (entry.isFile() && isSupportedFile(entry.name)) {
        try {
          if (await isBinaryFile(fullPath)) {
            console.log(`Skipping binary file: ${entryRelativePath}`);
            continue;
          }

          const stats = await fs.promises.stat(fullPath);
          let content = await fs.promises.readFile(fullPath, 'utf-8');
          
          // Defensive null byte removal just in case it appears after the first 512 bytes
          if (content.includes('\0')) {
            content = content.replace(/\0/g, '');
          }
          
          files.push({
            file_path: entryRelativePath,
            file_size: stats.size,
            programming_language: getLanguageFromFilename(entry.name),
            content
          });
        } catch (fileErr) {
          console.error(`Error reading file ${entryRelativePath}:`, fileErr);
          // Continue scanning even if one file fails
        }
      }
    }
  }

  await walk(baseDir);
  return files;
}
