const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const auth = require('../middleware/auth');
const {
  getAllMenuPackages,
  getMenuPackageById,
  createMenuPackage,
  updateMenuPackage,
  deleteMenuPackage,
} = require('../controllers/menuController');

const router = express.Router();

router.use(auth);
router.get('/', asyncHandler(getAllMenuPackages));
router.get('/:id', asyncHandler(getMenuPackageById));
router.post('/', asyncHandler(createMenuPackage));
router.put('/:id', asyncHandler(updateMenuPackage));
router.delete('/:id', asyncHandler(deleteMenuPackage));

module.exports = router;
