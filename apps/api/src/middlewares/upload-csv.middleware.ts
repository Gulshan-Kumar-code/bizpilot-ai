import multer from "multer";
import { ValidationError } from "../utils/errors";

export const uploadCsvMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB is generous for a product CSV
  fileFilter: (_req, file, cb) => {
    const okType =
      file.mimetype === "text/csv" || file.mimetype === "application/vnd.ms-excel" || file.originalname.endsWith(".csv");
    if (!okType) return cb(new ValidationError("Only CSV files are accepted"));
    cb(null, true);
  },
}).single("file");
