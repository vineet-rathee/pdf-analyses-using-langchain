import { QdrantClient } from "@qdrant/js-client-rest";

export const COLLECTION_NAME = process.env.QDRANT_COLLECTION;

let client;

export function getQdrantClient() {
  if (!client) {
    client = new QdrantClient({
      url: process.env.QDRANT_URL,
      apiKey: process.env.QDRANT_API_KEY,
    });
  }
  return client;
}
