import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { getChatModel } from "../config/gemini.js";

const NOT_FOUND = "I don't know based on the provided PDF.";

const prompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `You are a PDF question-answering assistant.
Rules:
1. Answer using ONLY the provided context.
2. Never make up facts.
3. If the answer is not present in the context, respond: "I don't know based on the provided PDF."
4. Cite the page numbers used in your answer.
5. Be clear and concise.

Context:
{context}`,
  ],
  ["human", "Question: {question}"],
]);

// Turn retrieved chunks into readable context with page labels
export function formatContext(chunks) {
  return chunks
    .map((c) => `[Page ${c.page}, Chunk ${c.chunkIndex}]\n${c.text}`)
    .join("\n\n---\n\n");
}

// Return source citations for the retrieved chunks
export function formatSources(chunks) {
  return chunks.map((c) => ({
    file: c.source,
    page: c.page,
    chunkIndex: c.chunkIndex,
  }));
}

// Generate an answer strictly grounded in the retrieved chunks
export async function generateAnswer(question, chunks) {
  if (chunks.length === 0) {
    return { answer: NOT_FOUND, sources: [] };
  }

  console.time("llm answer");
  const chain = prompt.pipe(getChatModel()).pipe(new StringOutputParser());
  const answer = (
    await chain.invoke({
      context: formatContext(chunks),
      question,
    })
  ).trim();
  console.timeEnd("llm answer");

  const isUnknown = answer.toLowerCase().startsWith("i don't know based on the provided pdf");

  return {
    answer: answer || NOT_FOUND,
    sources: isUnknown ? [] : formatSources(chunks),
  };
}
