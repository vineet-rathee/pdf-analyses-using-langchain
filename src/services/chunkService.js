import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const DEFAULT_CHUNK_SIZE = 1000;
const DEFAULT_CHUNK_OVERLAP = 200;

// Split page documents into overlapping chunks while preserving page metadata
export async function splitIntoChunks(
  documents,
  chunkSize = Number(process.env.CHUNK_SIZE) || DEFAULT_CHUNK_SIZE,
  chunkOverlap = Number(process.env.CHUNK_OVERLAP) || DEFAULT_CHUNK_OVERLAP
) {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize,
    chunkOverlap,
  });

  const splitDocs = await splitter.splitDocuments(documents);

  return splitDocs.map((doc, chunkIndex) => ({
    text: doc.pageContent.trim(),
    source: doc.metadata.source,
    page: doc.metadata.page,
    totalPages: doc.metadata.totalPages,
    documentId: doc.metadata.documentId,
    chunkIndex,
  }));
}
