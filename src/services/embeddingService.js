import { TaskType } from "@google/generative-ai";
import { getEmbeddingModel } from "../config/gemini.js";

// Generate embedding vectors for every PDF chunk
export async function embedChunks(chunks) {
  const model = getEmbeddingModel(TaskType.RETRIEVAL_DOCUMENT);
  const texts = chunks.map((chunk) => chunk.text);
  const vectors = await model.embedDocuments(texts);

  // @langchain/google-genai silently returns [] when a batch request fails
  if (vectors.some((v) => !v || v.length === 0)) {
    const err = new Error(
      "Gemini failed to generate embeddings (returned empty vectors). Check your GOOGLE_API_KEY, model name, quota, or chunk count."
    );
    err.statusCode = 502;
    throw err;
  }

  return vectors;
}

// Generate an embedding vector for the user's question
export async function embedQuestion(question) {
  const model = getEmbeddingModel(TaskType.RETRIEVAL_QUERY);
  return model.embedQuery(question);
}
