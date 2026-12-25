import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Document } from "@langchain/core/documents";
import { loadPdf } from "../src/services/pdfLoader.js";
import { splitIntoChunks } from "../src/services/chunkService.js";
import {
  formatContext,
  formatSources,
  generateAnswer,
} from "../src/services/answerService.js";

// Build a tiny valid PDF with extractable text
function makeSimplePdf(pages) {
  const objects = [];
  const add = (body) => {
    objects.push(body);
    return objects.length;
  };
  const fontId = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const pageIds = pages.map((text) => {
    const stream = `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`;
    const contentId = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    return add(
      `<< /Type /Page /Parent 0 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
  });
  const pagesId = add(
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`
  );
  for (const id of pageIds) {
    objects[id - 1] = objects[id - 1].replace("/Parent 0 0 R", `/Parent ${pagesId} 0 R`);
  }
  const catalogId = add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  return Buffer.from(pdf, "ascii");
}

test("loadPdf extracts pages and rejects empty or corrupted files", async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "pdf-simple-test-"));
  const emptyPath = path.join(tmpDir, "empty.pdf");
  const badPath = path.join(tmpDir, "bad.pdf");
  const goodPath = path.join(tmpDir, "good.pdf");

  try {
    await fs.writeFile(emptyPath, "");
    await fs.writeFile(badPath, "not a pdf");
    await fs.writeFile(
      goodPath,
      makeSimplePdf([
        "Page one talks about RAG.",
        "Page two talks about Qdrant.",
      ])
    );

    await assert.rejects(() => loadPdf(emptyPath, "d1", "empty.pdf"), /empty/i);
    await assert.rejects(() => loadPdf(badPath, "d1", "bad.pdf"), /corrupted/i);

    const { documents, totalPages } = await loadPdf(goodPath, "d1", "good.pdf");
    assert.equal(totalPages, 2);
    assert.equal(documents.length, 2);
    assert.equal(documents[0].metadata.page, 1);
    assert.equal(documents[1].metadata.page, 2);
    assert.equal(documents[0].metadata.source, "good.pdf");
    assert.equal(documents[0].metadata.documentId, "d1");
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test("splitIntoChunks keeps page metadata and adds chunkIndex", async () => {
  const docs = [
    new Document({
      pageContent: "RAG combines retrieval with generation. ".repeat(40),
      metadata: { source: "genai.pdf", page: 5, totalPages: 6, documentId: "doc-1" },
    }),
  ];

  const chunks = await splitIntoChunks(docs, 1000, 200);
  assert.ok(chunks.length >= 2);
  assert.equal(chunks[0].page, 5);
  assert.equal(chunks[0].chunkIndex, 0);
  assert.equal(chunks[1].chunkIndex, 1);
  assert.equal(chunks[0].source, "genai.pdf");
  assert.equal(chunks[0].documentId, "doc-1");
});

test("answerService formats context, sources, and empty retrieval fallback", async () => {
  const chunks = [
    { source: "genai.pdf", page: 5, chunkIndex: 3, text: "RAG uses retrieval." },
  ];

  assert.match(formatContext(chunks), /Page 5, Chunk 3/);
  assert.deepEqual(formatSources(chunks), [
    { file: "genai.pdf", page: 5, chunkIndex: 3 },
  ]);

  const fallback = await generateAnswer("Unknown?", []);
  assert.equal(fallback.answer, "I don't know based on the provided PDF.");
  assert.deepEqual(fallback.sources, []);
});
