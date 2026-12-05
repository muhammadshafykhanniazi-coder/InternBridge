const express = require('express');
const { authenticateUser } = require('../middleware/authenticateUser');
const { authorizePermission } = require('../middleware/authorize');
const { attachScope } = require('../middleware/scope');
const validate = require('../middleware/validate');
const { P } = require('../constants/permissions');
const v = require('../validators/submission.validators');
const submissionService = require('../services/submissionService');
const { uploadSingleFile, filePath } = require('../utils/storage');
const ApiError = require('../utils/ApiError');

const router = express.Router();
router.use(authenticateUser);

const canRead = authorizePermission(P.DOCUMENTS_READ, P.DOCUMENTS_READ_OWN);

// Loads :submissionId through the caller's scope (404 outside scope) into req.submission.
async function loadSubmission(req, res, next) {
  req.submission = await submissionService.loadInScope(req.scope, req.valid.params.submissionId);
  next();
}

// List: a student gets their own documents; staff get documents of students in their scope.
// ?awaiting=me lists only the documents waiting for the caller's decision.
router.get('/', canRead, validate({ query: v.listSubmissionsQuery }), attachScope, async (req, res) => {
  res.json(await submissionService.listSubmissions(req.scope, req.user, req.valid.query));
});

router.get('/:submissionId', canRead, validate({ params: v.submissionParams }), attachScope, loadSubmission, async (req, res) => {
  res.json({ submission: await submissionService.byId(req.submission._id) });
});

// Download the current file. Same checks as viewing: login, permission, scope.
router.get('/:submissionId/file', canRead, validate({ params: v.submissionParams }), attachScope, loadSubmission, async (req, res) => {
  const file = req.submission.file;
  if (!file) throw ApiError.notFound('This document has no file yet.');
  await new Promise((resolve, reject) => {
    res.download(filePath(file.key), file.originalName, (err) => (err ? reject(ApiError.notFound('File not found.')) : resolve()));
  });
});

// Student: start a document. Multipart form: docType, weekNo (weekly logs), form (JSON text), file.
// The guard runs BEFORE the upload, so files from people without permission are never saved.
router.post('/', authorizePermission(P.DOCUMENTS_UPLOAD_OWN), uploadSingleFile, validate({ body: v.createSubmissionSchema }), async (req, res) => {
  res.status(201).json({ submission: await submissionService.createSubmission(req.user._id, req.body, req.file, req) });
});

router.patch(
  '/:submissionId',
  authorizePermission(P.DOCUMENTS_UPLOAD_OWN),
  uploadSingleFile,
  validate({ params: v.submissionParams, body: v.updateSubmissionSchema }),
  attachScope,
  loadSubmission,
  async (req, res) => {
    res.json({ submission: await submissionService.updateSubmission(req.submission, req.user._id, req.body, req.file, req) });
  }
);

router.post(
  '/:submissionId/submit',
  authorizePermission(P.DOCUMENTS_UPLOAD_OWN),
  validate({ params: v.submissionParams }),
  attachScope,
  loadSubmission,
  async (req, res) => {
    res.json({ submission: await submissionService.submit(req.submission, req.user._id, req) });
  }
);

// Faculty Supervisor, Internship Incharge, Committee: decide at the stage that waits for their role.
router.post(
  '/:submissionId/review',
  authorizePermission(P.DOCUMENTS_REVIEW),
  validate({ params: v.submissionParams, body: v.reviewSchema }),
  attachScope,
  loadSubmission,
  async (req, res) => {
    res.json({ submission: await submissionService.review(req.submission, req.user, req.body, req) });
  }
);

module.exports = router;
