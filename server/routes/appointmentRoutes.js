const {
  getMyAppointments,
  bookAppointment,
  rescheduleAppointment,
  cancelAppointment,
  getQueueStatus,
  submitReview,
} = require('../controllers/appointmentController');

router.use(protect);

router.get('/', authorize('PATIENT'), getMyAppointments);
router.post('/', authorize('PATIENT'), bookAppointment);
router.patch('/:id/reschedule', authorize('PATIENT'), rescheduleAppointment);
router.patch(
  '/:id/cancel',
  authorize('PATIENT', 'RECEPTIONIST'),
  cancelAppointment,
);
router.get('/:id/queue', authorize('PATIENT'), getQueueStatus);
router.post('/:id/review', authorize('PATIENT'), submitReview);
