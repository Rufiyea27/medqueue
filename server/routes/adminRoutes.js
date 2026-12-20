const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  createDoctor,
  getDoctors,
  updateDoctorStatus,
  getAnalytics,
} = require('../controllers/adminController');

router.use(protect, authorize('SUPER_ADMIN'));

router.post('/doctors', createDoctor);
router.get('/doctors', getDoctors);
router.patch('/doctors/:id', updateDoctorStatus);
router.get('/analytics', getAnalytics);

module.exports = router;
