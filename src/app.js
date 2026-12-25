import express from "express";
import cors from "cors";
import pdfRoutes from "./routes/pdfRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({extended:true}));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/pdf", pdfRoutes);
app.use("/api/chat", chatRoutes);

// Simple error handler
app.use((err, _req, res, _next) => {
  const status = err.statusCode || err.status || 500;
  const message = err.data?.status?.error || err.message || "Something went wrong.";
  console.error("API Error:", status, message);
  res.status(status).json({ error: message });
});

export default app;
