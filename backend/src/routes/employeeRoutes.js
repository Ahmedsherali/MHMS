const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const auth = require('../middleware/auth');
const {
  getAllEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  terminateEmployee,
  deleteEmployee,
} = require('../controllers/employeeController');

const router = express.Router();

router.use(auth);
router.get('/', asyncHandler(getAllEmployees));
router.get('/:id', asyncHandler(getEmployeeById));
router.post('/', asyncHandler(createEmployee));
router.put('/:id', asyncHandler(updateEmployee));
router.patch('/:id/terminate', asyncHandler(terminateEmployee));
router.delete('/:id', asyncHandler(deleteEmployee));

module.exports = router;
