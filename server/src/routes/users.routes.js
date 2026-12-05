const express = require('express');
const { authenticateUser } = require('../middleware/authenticateUser');
const { authorizePermission } = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { P } = require('../constants/permissions');
const { idParams } = require('../validators/common');
const v = require('../validators/user.validators');
const userService = require('../services/userService');

const router = express.Router();

// Every route below needs a logged-in user with users:manage (the Internship Incharge).
router.use(authenticateUser);

router.get('/', authorizePermission(P.USERS_MANAGE), validate({ query: v.listUsersQuery }), async (req, res) => {
  res.json(await userService.listUsers(req.valid.query));
});

router.post('/students', authorizePermission(P.USERS_MANAGE), validate({ body: v.studentSchema }), async (req, res) => {
  const { user, tempPassword } = await userService.createStudent(req.body, req);
  res.status(201).json({ user, tempPassword });
});

router.post('/students/bulk', authorizePermission(P.USERS_MANAGE), validate({ body: v.bulkStudentsSchema }), async (req, res) => {
  const result = await userService.createStudentsBulk(req.body.students, req);
  res.status(result.created.length ? 201 : 400).json(result);
});

router.post('/staff', authorizePermission(P.USERS_MANAGE), validate({ body: v.staffSchema }), async (req, res) => {
  const { user, tempPassword } = await userService.createStaff(req.body, req);
  res.status(201).json({ user, tempPassword });
});

router.patch(
  '/:id/status',
  authorizePermission(P.USERS_MANAGE),
  validate({ params: idParams, body: v.statusSchema }),
  async (req, res) => {
    const user = await userService.setStatus(req.valid.params.id, req.body.status, req.body.reason, req);
    res.json({ user });
  }
);

router.post('/:id/reset-password', authorizePermission(P.USERS_MANAGE), validate({ params: idParams }), async (req, res) => {
  const { user, tempPassword } = await userService.resetPassword(req.valid.params.id, req);
  res.json({ user, tempPassword });
});

module.exports = router;
