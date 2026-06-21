const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('ADMIN'));

router.get('/analytics', adminController.getAnalytics);
router.get('/quality-queue', adminController.getQualityQueue);
router.get('/disputes', adminController.getDisputes);

module.exports = router;
