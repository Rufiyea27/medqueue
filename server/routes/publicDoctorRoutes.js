const express = require('express');
const router = express.Router();
const {
  listDoctors,
  getDoctorSlots,
} = require('../controllers/publicDoctorController');

router.get('/', listDoctors);
router.get('/:id/slots', getDoctorSlots);

module.exports = router;
