import { Router } from "express";
import { uploadSinglePdf } from "../middleware/uploadMiddleware.js";
import {
  uploadPdf,
  getPdfInfo,
  deletePdf,
} from "../controllers/pdfController.js";

const router = Router();

router.post("/upload", uploadSinglePdf, uploadPdf);
router.get("/:id", getPdfInfo);
router.delete("/:id", deletePdf);

export default router;
