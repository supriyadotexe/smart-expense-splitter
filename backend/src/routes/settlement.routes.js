const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth.middleware');
const settlementController = require('../controllers/settlement.controller');

router.post('/', auth, settlementController.settleUp);
router.get('/group/:groupId', auth, settlementController.getGroupSettlements);

module.exports = router;