const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const auth = require('../middleware/auth');
const {
  getAllCateringOrders,
  getCateringOrderById,
  createCateringOrder,
  updateCateringOrder,
  deleteCateringOrder,
} = require('../controllers/cateringController');

const router = express.Router();

router.use(auth);
router.get('/', asyncHandler(getAllCateringOrders));
router.get('/:id', asyncHandler(getCateringOrderById));
router.post('/', asyncHandler(createCateringOrder));
router.put('/:id', asyncHandler(updateCateringOrder));
router.delete('/:id', asyncHandler(deleteCateringOrder));

module.exports = router;
