const express = require('express');
const router = express.Router();
const cityController = require('../controllers/cityController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', cityController.listCities);
router.post('/', authenticate, authorize('ADMIN'), cityController.createCity);
router.put('/:cityId/pricing', authenticate, authorize('ADMIN'), cityController.setCityPricing);

module.exports = router;
