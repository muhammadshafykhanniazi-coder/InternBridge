const express = require('express');
const { authenticateUser } = require('../middleware/authenticateUser');
const { authorizePermission } = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { P } = require('../constants/permissions');
const v = require('../validators/academic.validators');
const academicService = require('../services/academicService');

const router = express.Router();
router.use(authenticateUser);

router.get('/departments', authorizePermission(P.ACADEMICS_READ), async (req, res) => {
  res.json({ items: await academicService.listDepartments() });
});

router.post('/departments', authorizePermission(P.ACADEMICS_MANAGE), validate({ body: v.departmentSchema }), async (req, res) => {
  res.status(201).json({ department: await academicService.createDepartment(req.body, req) });
});

router.get('/programs', authorizePermission(P.ACADEMICS_READ), validate({ query: v.programQuery }), async (req, res) => {
  const filter = req.valid.query.department ? { department: req.valid.query.department } : {};
  res.json({ items: await academicService.listPrograms(filter) });
});

router.post('/programs', authorizePermission(P.ACADEMICS_MANAGE), validate({ body: v.programSchema }), async (req, res) => {
  res.status(201).json({ program: await academicService.createProgram(req.body, req) });
});

module.exports = router;
