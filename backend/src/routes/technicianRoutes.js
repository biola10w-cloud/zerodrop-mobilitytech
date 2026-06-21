const express = require('express');
const router = express.Router();
const technicianController = require('../controllers/technicianController');
const routeController = require('../controllers/routeController');
const { authenticate, authorize } = require('../middleware/auth');

router.patch('/availability', authenticate, authorize('TECHNICIAN'), technicianController.setAvailability);
router.patch('/location', authenticate, authorize('TECHNICIAN'), technicianController.updateLocation);
router.get('/earnings', authenticate, authorize('TECHNICIAN'), technicianController.getEarnings);
router.get('/route/today', authenticate, authorize('TECHNICIAN'), routeController.getOptimizedRoute);
router.get('/', authenticate, authorize('ADMIN'), technicianController.listTechnicians);

module.exports = router;
