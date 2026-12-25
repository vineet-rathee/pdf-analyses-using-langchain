# Chat with PDF (RAG Application)

Simple PDF-based RAG backend built with **Node.js (ES Modules)**, **Express**, **LangChain.js**, **Gemini**, **Qdrant**, and **Multer**.

## How it works

**Upload flow (`POST /api/pdf/upload`)**
1. `uploadMiddleware.js` — accepts a single `.pdf` file via Multer.
2. `pdfLoader.js` — extracts text page-by-page using LangChain `PDFLoader`.
3. `chunkService.js` — splits text with `RecursiveCharacterTextSplitter` (`1000` size, `200` overlap) while keeping page numbers.
4. `embeddingService.js` — creates Gemini embeddings for each chunk.
5. `vectorStore.js` — stores vectors + metadata (`text`, `source`, `page`, `chunkIndex`, `documentId`) in Qdrant.

**Chat flow (`POST /api/chat`)**
1. `embeddingService.js` — embeds the user's question.
2. `retrievalService.js` + `vectorStore.js` — finds the top 5 matching chunks filtered by `documentId`.
3. `answerService.js` — passes the context and question to Gemini with strict grounding rules and returns the answer + source citations.

## Setup

```bash
npm install
cp .env.example .env   # add your GOOGLE_API_KEY, QDRANT_URL, QDRANT_API_KEY
npm run dev
```

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/pdf/upload` | Upload & index a PDF (form field: `file`) |
| `POST` | `/api/chat` | Ask a question about a PDF |
| `GET` | `/api/pdf/:id` | Get document info |
| `DELETE` | `/api/pdf/:id` | Delete a document and its vectors |

### Example `curl` commands

```bash
# 1. Upload a PDF
curl -X POST http://localhost:3000/api/pdf/upload -F "file=@./sample.pdf"

# 2. Ask a question (use documentId returned above)
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"documentId":"YOUR_DOCUMENT_ID","question":"What is the main topic?"}'

# 3. Get document info
curl http://localhost:3000/api/pdf/YOUR_DOCUMENT_ID

# 4. Delete document
curl -X DELETE http://localhost:3000/api/pdf/YOUR_DOCUMENT_ID
```

## Tests

```bash
npm test
```
# pdf-analyses-using-langchain
