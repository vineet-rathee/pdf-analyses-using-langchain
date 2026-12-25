import { embedQuestion } from "./embeddingService.js";
import { searchChunks } from "./vectorStore.js";

// Embed the question and fetch the top matching chunks for the given documentId
export async function retrieveRelevantChunks(documentId, question) {
  const topK = Number(process.env.TOP_K) || 5;
  const queryVector = await embedQuestion(question);
  return searchChunks(queryVector, documentId, topK);
}
