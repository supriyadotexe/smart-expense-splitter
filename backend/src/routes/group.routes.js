const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth.middleware');
const groupController = require('../controllers/group.controller');

router.post('/', auth, groupController.createGroup);
router.post('/:groupId/add', auth, groupController.addMember);
router.post('/:groupId/remove', auth, groupController.removeMember);
router.get('/', auth, groupController.getGroups);
router.get('/:groupId', auth, groupController.getGroupById);

module.exports = router;