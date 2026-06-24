# CodeLens AI

CodeLens AI is a Retrieval-Augmented Generation (RAG) application that allows you to "chat with your codebase". It enables users to upload a repository as a ZIP archive, automatically processes and embeds the code, and provides a conversational interface to ask questions about the repository.

## Architecture & Tech Stack

This project is structured as a monorepo containing a frontend web application and a backend API server, powered by a vector database and local AI models.

### Frontend
- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4, Framer Motion for animations
- **Components**: Shadcn UI, Base UI, Radix UI (Vaul)
- **State & Data Fetching**: Tanstack React Query, Axios
- **Icons**: Lucide React

### Backend
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL with `pgvector` extension for vector similarity search
- **Caching**: Redis for semantic caching of AI responses
- **File Processing**: `multer` for uploads, `unzipper` to extract repositories

### AI & Embeddings
- **Generation Provider**: Ollama (default: `qwen3:4b`)
- **Embedding Provider**: Ollama (model: `nomic-embed-text`)
- **Fallback Generation**: Google Gemini AI (SDK integrated, but currently set to inactive in favor of local Ollama models)

## Features

- **Repository Upload**: Upload entire codebases via ZIP files.
- **Automated Processing pipeline**:
  - Scanning and counting files
  - Automatic chunking of code
  - Generating embeddings and storing them in pgvector
- **Context-Aware Chat**: Ask questions and get answers directly sourced from the codebase.
- **Advanced Retrieval**: Retrieves top 10 chunks, re-ranks them by similarity, and sends the most relevant chunks to the LLM.
- **Semantic Caching**: Uses Redis to cache responses to identical queries for faster load times and reduced LLM usage.
- **Analytics**: View statistics on chunks, tokens, similarity scores, and generation performance in the debug/dashboard view.

## Prerequisites

- [Node.js](https://nodejs.org/) (v20+ recommended)
- [Docker & Docker Compose](https://www.docker.com/) (for PostgreSQL, Redis, or the full stack)
- [Ollama](https://ollama.com/) running locally with the required models (`qwen3:4b` and `nomic-embed-text`)

## Setup & Installation

You can run CodeLens AI using a full Docker stack or locally for development.

### Option 1: Full Docker Stack (Recommended)
The easiest way to run the entire application (PostgreSQL, Redis, Backend, Frontend) is using Docker Compose.

1. **Set Environment Variables**: Create a `.env` file in the root directory and add any optional keys:
   ```env
   GEMINI_API_KEY=your_gemini_key_here
   ```

2. **Start the Stack**:
   ```bash
   docker compose up -d --build
   ```
   The frontend will be available at `http://localhost:3000` and the backend API at `http://localhost:4000`.

### Option 2: Local Development Mode

If you want to run the frontend and backend locally with hot-reloading:

#### 1. Start the Infrastructure (Postgres & Redis)
The project uses Docker Compose to spin up PostgreSQL (with `pgvector`) and Redis.
```bash
docker compose up -d postgres redis
```

#### 2. Environment Variables
Set up environment variables for both the frontend and backend.

**Backend (`apps/backend/.env`)**
```env
PORT=4000
DATABASE_URL=postgresql://codelens_user:codelens_secure_password@localhost:5432/codelens_db
REDIS_URL=redis://localhost:6379
UPLOAD_DIR=/tmp/codelens_uploads
GENERATION_PROVIDER=ollama
OLLAMA_GENERATION_MODEL=qwen3:4b
# Optional: GEMINI_API_KEY=your_gemini_key_here
```

**Frontend (`apps/frontend/.env.local`)**
```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

#### 3. Install Dependencies
```bash
# In the root directory
cd apps/backend
npm install

cd ../frontend
npm install
```

#### 4. Running the Application

**Run Backend (Development)**
```bash
cd apps/backend
npm run dev
```

**Run Frontend (Development)**
```bash
cd apps/frontend
npm run dev
```

The frontend will be available at `http://localhost:3000` and the backend API at `http://localhost:4000`.

## API Endpoints (Backend)
- `POST /repositories/upload`: Upload a ZIP file containing the codebase.
- `GET /repositories`: List all uploaded repositories.
- `GET /repositories/:id/stats`: Get file stats for a repo.
- `GET /repositories/:id/embeddings/stats`: Get embedding progress stats.
- `POST /ask`: Generate an answer to a question using RAG.
- `POST /ask/debug`: Same as `/ask` but includes retrieval metrics, chunk length, and similarity scores.
