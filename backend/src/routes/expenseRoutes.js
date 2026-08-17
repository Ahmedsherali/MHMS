const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const auth = require('../middleware/auth');
const {
  getAllExpenses,
  getExpenseSummary,
  createExpense,
  updateExpense,
  deleteExpense,
} = require('../controllers/expenseController');

const router = express.Router();

router.use(auth);
router.get('/summary', asyncHandler(getExpenseSummary));
router.get('/', asyncHandler(getAllExpenses));
router.post('/', asyncHandler(createExpense));
router.put('/:id', asyncHandler(updateExpense));
router.delete('/:id', asyncHandler(deleteExpense));

module.exports = router;
