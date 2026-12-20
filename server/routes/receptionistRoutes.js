const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  getTodayAppointments,
  addWalkIn,
  updateAppointmentStatus,
} = require('../controllers/receptionistController');

router.use(protect, authorize('RECEPTIONIST'));

router.get('/appointments/today', getTodayAppointments);
router.post('/walk-in', addWalkIn);
router.patch('/appointments/:id/status', updateAppointmentStatus);

module.exports = router;