const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth.middleware');
const expenseController = require('../controllers/expense.controller');

router.post('/', auth, expenseController.addExpense);
router.put('/:expenseId', auth, expenseController.updateExpense);
router.delete('/:expenseId', auth, expenseController.deleteExpense);
router.get('/categories', auth, expenseController.getExpenseCategories);
router.get('/user-balances', auth, expenseController.getUserBalances);
router.get('/group/:groupId', auth, expenseController.getGroupExpenses);
router.get('/group/:groupId/balances', auth, expenseController.getGroupBalances);
router.get('/group/:groupId/category-breakdown', auth, expenseController.getCategoryBreakdown);
router.get('/group/:groupId/monthly-spending', auth, expenseController.getMonthlySpending);

module.exports = router;