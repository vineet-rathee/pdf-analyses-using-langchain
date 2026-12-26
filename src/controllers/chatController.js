import { retrieveRelevantChunks } from "../services/retrievalService.js";
import { generateAnswer } from "../services/answerService.js";

// POST /api/chat
export async function chatWithPdf(req, res, next) {
  try {
    const { documentId, question } = req.body || {};

    if (!documentId || !question) {
      return res.status(400).json({ error: "Both documentId and question are required." });
    }
    
    // 1. Find the most relevant chunks for this PDF
    const chunks = await retrieveRelevantChunks(documentId, question.trim());

    // 2. Generate a grounded answer with page citations
    const result = await generateAnswer(question.trim(), chunks);

    console.log("Result from llm arrived ...");

    return res.json(result);
  } catch (error) {
    return next(error);
  }
}
