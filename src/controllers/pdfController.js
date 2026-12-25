import crypto from "node:crypto";
import fs from "node:fs/promises";
import { loadPdf } from "../services/pdfLoader.js";
import { splitIntoChunks } from "../services/chunkService.js";
import { embedChunks } from "../services/embeddingService.js";
import {
  saveChunks,
  getDocumentInfo,
  deleteDocument,
} from "../services/vectorStore.js";

// POST /api/pdf/upload
export async function uploadPdf(req, res, next) {
  if (!req.file) {
    return res.status(400).json({ error: 'Please upload a PDF using field name "file".' });
  }

  const documentId = crypto.randomUUID();
  const { path: filePath, originalname: fileName } = req.file;

  try {
    // 1. Extract text page by page from the PDF
    const { documents, totalPages } = await loadPdf(filePath, documentId, fileName);

    // 2. Split pages into overlapping chunks
    const chunks = await splitIntoChunks(documents);

    // 3. Generate embeddings for all chunks
    const embeddings = await embedChunks(chunks);

    // 4. Store vectors and metadata in Qdrant
    const totalChunks = await saveChunks(chunks, embeddings);

    return res.status(201).json({
      message: "PDF uploaded and indexed successfully.",
      documentId,
      file: fileName,
      totalPages,
      totalChunks,
    });
  } catch (error) {
    return next(error);
  } finally {
    // Always remove the temporary uploaded file
    await fs.unlink(filePath).catch(() => {});
  }
}

// GET /api/pdf/:id
export async function getPdfInfo(req, res, next) {
  try {
    const info = await getDocumentInfo(req.params.id);
    if (!info) {
      return res.status(404).json({ error: "Document not found." });
    }
    return res.json(info);
  } catch (error) {
    return next(error);
  }
}

// DELETE /api/pdf/:id
export async function deletePdf(req, res, next) {
  try {
    const deleted = await deleteDocument(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "Document not found." });
    }
    return res.json({
      message: "Document and its vectors deleted successfully.",
      documentId: deleted.documentId,
      file: deleted.file,
      deletedChunks: deleted.totalChunks,
    });
  } catch (error) {
    return next(error);
  }
}
