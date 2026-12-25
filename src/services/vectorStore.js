import crypto from "node:crypto";
import { getQdrantClient, COLLECTION_NAME } from "../config/qdrant.js";

// Helper: Qdrant filter to isolate a single PDF by its documentId
const docFilter = (documentId) => ({
  must: [{ key: "documentId", match: { value: documentId } }],
});

// Create the Qdrant collection and documentId index if they don't exist yet
async function ensureCollection(vectorSize) {
  const client = getQdrantClient();
  const { collections } = await client.getCollections();
  const exists = collections.some((c) => c.name === COLLECTION_NAME);

  if (!exists) {
    await client.createCollection(COLLECTION_NAME, {
      vectors: { size: vectorSize, distance: "Cosine" },
    });

    // Qdrant Cloud requires a payload index before filtering on a field
    await client.createPayloadIndex(COLLECTION_NAME, {
      field_name: "documentId",
      field_schema: "keyword",
      wait: true,
    });
  } else {
    const info = await client.getCollection(COLLECTION_NAME);
    const existingSize = info.config?.params?.vectors?.size;
    if (existingSize && existingSize !== vectorSize) {
      const err = new Error(
        `Qdrant collection "${COLLECTION_NAME}" has vector size ${existingSize}, but got ${vectorSize}. Match EMBEDDING_DIMENSION or use a new collection.`
      );
      err.statusCode = 409;
      throw err;
    }
  }
}

// Save all chunk vectors and their metadata into Qdrant
export async function saveChunks(chunks, embeddings) {
  const client = getQdrantClient();
  await ensureCollection(embeddings[0].length);

  const uploadedAt = new Date().toISOString();
  const points = chunks.map((chunk, i) => ({
    id: crypto.randomUUID(),
    vector: embeddings[i],
    payload: { ...chunk, uploadedAt },
  }));

  await client.upsert(COLLECTION_NAME, { wait: true, points });
  return points.length;
}

// Find the top-K most similar chunks belonging to a specific documentId
export async function searchChunks(queryVector, documentId, topK = 5) {
  const client = getQdrantClient();
  const results = await client.query(COLLECTION_NAME, {
    query: queryVector,
    limit: topK,
    filter: docFilter(documentId),
    with_payload: true,
  });

  return results.points.map((hit) => ({
    score: hit.score,
    ...hit.payload,
  }));
}

// Fetch summary metadata for a document stored in Qdrant
export async function getDocumentInfo(documentId) {
  const client = getQdrantClient();
  const { points } = await client.scroll(COLLECTION_NAME, {
    filter: docFilter(documentId),
    limit: 1000,
    with_payload: true,
    with_vector: false,
  });

  if (points.length === 0) return null;

  const first = points[0].payload;
  const pages = [...new Set(points.map((p) => p.payload.page))].sort((a, b) => a - b);

  return {
    documentId,
    file: first.source,
    totalChunks: points.length,
    totalPages: first.totalPages ?? pages.length,
    pages,
    uploadedAt: first.uploadedAt,
  };
}

// Delete all vectors belonging to a documentId
export async function deleteDocument(documentId) {
  const info = await getDocumentInfo(documentId);
  if (!info) return null;

  const client = getQdrantClient();
  await client.delete(COLLECTION_NAME, {
    wait: true,
    filter: docFilter(documentId),
  });

  return info;
}
