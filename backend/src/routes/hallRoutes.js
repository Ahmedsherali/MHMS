const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const auth = require('../middleware/auth');
const {
  getAllHalls,
  getHallById,
  createHall,
  updateHall,
  deleteHall,
} = require('../controllers/hallController');

const router = express.Router();

router.use(auth);
router.get('/', asyncHandler(getAllHalls));
router.get('/:id', asyncHandler(getHallById));
router.post('/', asyncHandler(createHall));
router.put('/:id', asyncHandler(updateHall));
router.delete('/:id', asyncHandler(deleteHall));

module.exports = router;
