// File uploads with multer. Files are saved under env.uploadDir with a random
// name, so a student can never choose the path or overwrite someone else's file.
// The folder is NOT served statically: downloads go through GET /submissions/:id/file,
// which checks login, permission and scope first.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');
const ApiError = require('./ApiError');

// Only these file types are accepted. The extension comes from this list, not from the user.
const ALLOWED_TYPES = Object.freeze({
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'image/png': '.png',
  'image/jpeg': '.jpg',
});

function ensureUploadDir() {
  fs.mkdirSync(env.uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    try {
      ensureUploadDir();
      cb(null, env.uploadDir);
    } catch (err) {
      cb(err);
    }
  },
  filename(req, file, cb) {
    cb(null, `${crypto.randomUUID()}${ALLOWED_TYPES[file.mimetype]}`);
  },
});

const multerSingle = multer({
  storage,
  limits: { fileSize: env.maxUploadMb * 1024 * 1024, files: 1, fields: 20 },
  fileFilter(req, file, cb) {
    if (!ALLOWED_TYPES[file.mimetype]) return cb(ApiError.badRequest('Only PDF, DOCX, PNG or JPG files are allowed.'));
    cb(null, true);
  },
}).single('file');

// Express middleware: accepts one optional file in the "file" field.
// Multer's own errors (too big, too many files) become friendly 400s.
function uploadSingleFile(req, res, next) {
  multerSingle(req, res, (err) => {
    if (!err) return next();
    if (err instanceof ApiError) return next(err);
    if (err instanceof multer.MulterError) {
      const message = err.code === 'LIMIT_FILE_SIZE' ? `The file is larger than ${env.maxUploadMb} MB.` : `Upload problem: ${err.message}.`;
      return next(ApiError.badRequest(message));
    }
    return next(err);
  });
}

// Absolute path of a stored file. Refuses anything that would escape the upload folder.
function filePath(key) {
  const full = path.resolve(env.uploadDir, key);
  if (path.dirname(full) !== path.resolve(env.uploadDir)) throw ApiError.notFound('File not found.');
  return full;
}

async function removeFile(key) {
  if (!key) return;
  await fs.promises.unlink(filePath(key)).catch(() => {});
}

// Turns multer's req.file into what we store on the Submission.
function toStoredFile(file) {
  return { key: file.filename, originalName: file.originalname, mimeType: file.mimetype, size: file.size, uploadedAt: new Date() };
}

module.exports = { uploadSingleFile, filePath, removeFile, toStoredFile, ALLOWED_TYPES };
