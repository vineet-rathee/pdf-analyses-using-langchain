import fs from "node:fs/promises";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { Document } from "@langchain/core/documents";

// Load a PDF page by page and attach source, page number, and documentId metadata
export async function loadPdf(filePath, documentId, sourceName) {
  const stats = await fs.stat(filePath);
  if (stats.size === 0) {
    const err = new Error("Uploaded PDF is empty.");
    err.statusCode = 400;
    throw err;
  }

  let rawDocs;
  try {
    const loader = new PDFLoader(filePath, { splitPages: true });
    rawDocs = await loader.load();
  } catch {
    const err = new Error("Failed to read PDF. The file may be corrupted or encrypted.");
    err.statusCode = 400;
    throw err;
  }

  const totalPages = rawDocs[0]?.metadata?.pdf?.totalPages ?? rawDocs.length;

  // Clean empty pages while keeping the original page number for citations
  const documents = rawDocs
    .map((doc, index) => new Document({
      pageContent: doc.pageContent.replaceAll("\u0000", "").trim(),
      metadata: {
        source: sourceName,
        page: doc.metadata?.loc?.pageNumber ?? index + 1,
        totalPages,
        documentId,
      },
    }))
    .filter((doc) => doc.pageContent.length > 0);

  if (documents.length === 0) {
    const err = new Error("No readable text found in this PDF.");
    err.statusCode = 400;
    throw err;
  }

  return { documents, totalPages };
}
