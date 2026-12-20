const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  getDashboard,
  getPatients,
  getPatientById,
  getAppointments,
  completeConsultation,
  getReceptionists,
  createReceptionist,
  getProfile,
  updateProfile,
} = require('../controllers/doctorController');

router.use(protect, authorize('DOCTOR'));

router.get('/dashboard', getDashboard);
router.get('/patients', getPatients);
router.get('/patients/:id', getPatientById);
router.get('/appointments', getAppointments);
router.post('/appointments/:id/complete-consultation', completeConsultation);
router.get('/receptionists', getReceptionists);
router.post('/receptionists', createReceptionist);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);

module.exports = router;
