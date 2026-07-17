import multer from "multer";
import { ValidationError } from "../utils/errors";

// Memory storage (not disk) since the buffer goes straight to Cloudinary —
// no need to persist to the container's local filesystem at all.
export const uploadPdfMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB — generous for a policy/manual PDF
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      return cb(new ValidationError("Only PDF files are accepted"));
    }
    cb(null, true);
  },
}).single("file");
