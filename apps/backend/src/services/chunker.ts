export interface Chunk {
  chunk_index: number;
  content: string;
  line_start: number;
  line_end: number;
}

export function chunkFileContent(content: string): Chunk[] {
  const lines = content.split('\n');
  const chunks: Chunk[] = [];
  
  const MIN_LINES = 50;
  const MAX_LINES = 100;
  const OVERLAP = 10;
  
  if (lines.length === 0 || content.trim() === '') {
    return chunks;
  }
  
  let i = 0;
  let chunkIndex = 0;
  
  while (i < lines.length) {
    let chunkEnd = i + MIN_LINES;
    
    // If remaining lines are less than MAX_LINES, just take all of them
    if (lines.length - i <= MAX_LINES) {
      chunkEnd = lines.length;
    } else {
      // Find a natural boundary between MIN_LINES and MAX_LINES
      let foundBoundary = false;
      const maxPossibleEnd = Math.min(i + MAX_LINES, lines.length);
      
      for (let j = chunkEnd; j < maxPossibleEnd; j++) {
        const line = lines[j].trim();
        // Natural boundaries: empty line, closing braces, closing tags
        if (line === '' || line === '}' || line === '};' || line.startsWith('</')) {
          chunkEnd = j + 1;
          foundBoundary = true;
          break;
        }
      }
      
      if (!foundBoundary) {
        chunkEnd = maxPossibleEnd;
      }
    }
    
    const chunkContent = lines.slice(i, chunkEnd).join('\n');
    chunks.push({
      chunk_index: chunkIndex++,
      content: chunkContent,
      line_start: i + 1,
      line_end: chunkEnd,
    });
    
    // If we've reached the end, stop
    if (chunkEnd >= lines.length) {
      break;
    }
    
    // Advance i, maintaining the overlap
    i = chunkEnd - OVERLAP;
    // Ensure we always move forward
    if (i <= chunks[chunks.length - 1].line_start - 1) {
      i = chunks[chunks.length - 1].line_start; // Move at least 1 line forward
    }
  }
  
  return chunks;
}
