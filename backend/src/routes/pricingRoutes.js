const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const auth = require('../middleware/auth');
const {
  getPricingSettingsHandler,
  updatePricingSettings,
} = require('../controllers/pricingController');

const router = express.Router();

router.use(auth);
router.get('/', asyncHandler(getPricingSettingsHandler));
router.put('/', asyncHandler(updatePricingSettings));

module.exports = router;
