import path from 'path';
import multer from 'multer';
import { STATUS_CODES } from 'http';
import { BadRequestError } from '../errors/http-errors.js';

const maxBytes = 10 * 1024 * 1024;
const allowedMime = new Set(['application/pdf', 'text/plain']);

const storage = multer.memoryStorage();

export const uploadFile = multer({
  storage,
  limits: { fileSize: maxBytes },
  fileFilter(_req, file, cb): void {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.pdf' && ext !== '.txt') {
      cb(new BadRequestError('Only .pdf and .txt files are allowed.', STATUS_CODES.BAD_REQUEST));
      return;
    }
    if (!allowedMime.has(file?.mimetype)) {
      cb(
        new BadRequestError(
          'Invalid file type. Upload a PDF (application/pdf) or plain text (text/plain).',
          STATUS_CODES.BAD_REQUEST
        )
      );
      return;
    }
    cb(null, true);
  },
});
