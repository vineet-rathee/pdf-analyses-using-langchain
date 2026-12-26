import { embedQuestion } from "./embeddingService.js";
import { searchChunks } from "./vectorStore.js";

// Embed the question and fetch the top matching chunks for the given documentId
export async function retrieveRelevantChunks(documentId, question) {
  const topK = Number(process.env.TOP_K) || 5;

  console.time("query to vector");
  const queryVector = await embedQuestion(question);
  console.timeEnd("query to vector");

  console.time("vector search in qdrant");
  const chunks = searchChunks(queryVector, documentId, topK);
  console.timeEnd("vector search in qdrant");

  return chunks;
}
