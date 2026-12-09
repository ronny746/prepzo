const express = require('express');
const router = express.Router();
const authMiddleware = require('../../middlewares/auth.middleware');
const rbacMiddleware = require('../../middlewares/rbac.middleware');
const { ROLES } = require('../../config/constants');
const RevisionController = require('./revision.controller');

router.use(authMiddleware);
router.get('/', rbacMiddleware.requireRole([ROLES.STUDENT]), RevisionController.getMyRevision);

module.exports = router;
