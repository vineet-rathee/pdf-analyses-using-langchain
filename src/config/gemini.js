import {
  ChatGoogleGenerativeAI,
  GoogleGenerativeAIEmbeddings,
} from "@langchain/google-genai";
import { TaskType } from "@google/generative-ai";

// chat model to get answer 
export function getChatModel() {
  return new ChatGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_CHAT_API_KEY,
    model: process.env.GOOGLE_CHAT_MODEL,
    temperature: 0,
  });
}

// chat model to generate embedings
export function getEmbeddingModel(taskType = TaskType.RETRIEVAL_DOCUMENT) {
  const dimension = Number(process.env.EMBEDDING_DIMENSION);

  return new GoogleGenerativeAIEmbeddings({
    apiKey: process.env.GOOGLE_API_KEY,
    model: process.env.GOOGLE_EMBEDDING_MODEL,
    taskType,
    ...(dimension > 0 ? { outputDimensionality: dimension } : {}),
  });
}
