const Appointment = require('../models/Appointment');
const DoctorProfile = require('../models/DoctorProfile');
const Review = require('../models/Review');
const { toMinutes, toHHMM } = require('../utils/slotGenerator');

const determinePatientTag = async (doctorId, patientId) => {
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  const cutoffDate = ninetyDaysAgo.toISOString().split('T')[0];

  const recentVisit = await Appointment.findOne({
    doctorId,
    patientId,
    status: 'COMPLETED',
    date: { $gte: cutoffDate },
  });

  return recentVisit ? 'FOLLOW_UP' : 'NEW_PATIENT';
};

const getNextQueueNumber = async (doctorId, date) => {
  const last = await Appointment.findOne({ doctorId, date })
    .sort({ queueNumber: -1 })
    .select('queueNumber')
    .lean();
  return last ? last.queueNumber + 1 : 1;
};

exports.bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, startTime, visitType, remarks } = req.body;
    const patientId = req.user._id;

    if (!doctorId || !date || !startTime || !visitType) {
      return res.status(400).json({
        success: false,
        message: 'doctorId, date, startTime, and visitType are required',
        code: 'VALIDATION_ERROR',
      });
    }

    const doctor = await DoctorProfile.findById(doctorId);
    if (!doctor || !doctor.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
        code: 'DOCTOR_NOT_FOUND',
      });
    }

    const endTime = toHHMM(
      toMinutes(startTime) + (doctor.consultationDurationMins || 15),
    );
    const patientTag = await determinePatientTag(doctorId, patientId);
    const queueNumber = await getNextQueueNumber(doctorId, date);

    const appointment = await Appointment.create({
      doctorId,
      patientId,
      date,
      startTime,
      endTime,
      visitType,
      patientTag,
      status: 'BOOKED',
      queueNumber,
      remarks: remarks || '',
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`queue:${doctorId}:${date}`).emit('queue-updated', {
        doctorId,
        date,
        appointmentId: appointment._id,
        newStatus: appointment.status,
        updatedAt: new Date().toISOString(),
      });
    }

    res.status(201).json({
      success: true,
      appointment,
    });
  } catch (err) {
    next(err);
  }
};

exports.rescheduleAppointment = async (req, res, next) => {
  try {
    const { date, startTime, visitType } = req.body;
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
        code: 'NOT_FOUND',
      });
    }

    if (String(appointment.patientId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only reschedule your own appointments',
        code: 'FORBIDDEN',
      });
    }

    if (['COMPLETED', 'CANCELLED'].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot reschedule a ${appointment.status} appointment`,
        code: 'INVALID_STATUS',
      });
    }

    const doctor = await DoctorProfile.findById(appointment.doctorId);
    const newDate = date || appointment.date;
    const newStartTime = startTime || appointment.startTime;
    const newEndTime = toHHMM(
      toMinutes(newStartTime) + (doctor?.consultationDurationMins || 15),
    );

    if (newDate !== appointment.date) {
      appointment.queueNumber = await getNextQueueNumber(
        appointment.doctorId,
        newDate,
      );
    }

    appointment.date = newDate;
    appointment.startTime = newStartTime;
    appointment.endTime = newEndTime;
    if (visitType) appointment.visitType = visitType;
    appointment.status = 'BOOKED';

    await appointment.save();

    res.status(200).json({
      success: true,
      appointment: {
        _id: appointment._id,
        date: appointment.date,
        startTime: appointment.startTime,
        endTime: appointment.endTime,
        visitType: appointment.visitType,
        status: appointment.status,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
        code: 'NOT_FOUND',
      });
    }

    const isOwner = String(appointment.patientId) === String(req.user._id);
    const isReceptionist =
      req.user.role === 'RECEPTIONIST' &&
      String(req.user.assignedDoctorId) === String(appointment.doctorId);

    if (!isOwner && !isReceptionist) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this appointment',
        code: 'FORBIDDEN',
      });
    }

    appointment.status = 'CANCELLED';
    appointment.cancelReason = req.body.reason || '';
    await appointment.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`queue:${appointment.doctorId}:${appointment.date}`).emit(
        'queue-updated',
        {
          doctorId: appointment.doctorId,
          date: appointment.date,
          appointmentId: appointment._id,
          newStatus: 'CANCELLED',
          updatedAt: new Date().toISOString(),
        },
      );
    }

    res.status(200).json({
      success: true,
      message: 'Appointment cancelled and slot released',
      appointment: {
        _id: appointment._id,
        status: appointment.status,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getQueueStatus = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id).populate(
      'doctorId',
      'name consultationDurationMins',
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
        code: 'NOT_FOUND',
      });
    }

    if (String(appointment.patientId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this queue',
        code: 'FORBIDDEN',
      });
    }

    const ongoing = await Appointment.findOne({
      doctorId: appointment.doctorId._id,
      date: appointment.date,
      status: 'IN_CONSULTATION',
    })
      .select('queueNumber')
      .lean();

    const patientsAhead = await Appointment.countDocuments({
      doctorId: appointment.doctorId._id,
      date: appointment.date,
      queueNumber: { $lt: appointment.queueNumber },
      status: { $in: ['BOOKED', 'PRESENT_IN_CLINIC', 'IN_CONSULTATION'] },
    });

    const duration = appointment.doctorId.consultationDurationMins || 15;

    res.status(200).json({
      success: true,
      queue: {
        appointmentId: appointment._id,
        doctorId: appointment.doctorId._id,
        doctorName: appointment.doctorId.name,
        date: appointment.date,
        yourTokenNumber: appointment.queueNumber,
        currentlyServingToken: ongoing ? ongoing.queueNumber : 0,
        patientsAhead,
        estimatedWaitMins: patientsAhead * duration,
        status: appointment.status,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.submitReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
        code: 'NOT_FOUND',
      });
    }

    if (String(appointment.patientId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only review your own appointment',
        code: 'FORBIDDEN',
      });
    }

    if (appointment.status !== 'COMPLETED') {
      return res.status(400).json({
        success: false,
        message: 'You can rate only after the appointment is completed',
        code: 'APPOINTMENT_NOT_COMPLETED',
      });
    }

    const review = await Review.create({
      appointmentId: appointment._id,
      doctorId: appointment.doctorId,
      patientId: req.user._id,
      rating,
      comment: comment || '',
    });

    // Recompute doctor average rating
    const stats = await Review.aggregate([
      { $match: { doctorId: appointment.doctorId } },
      {
        $group: {
          _id: '$doctorId',
          avg: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);

    if (stats.length > 0) {
      await DoctorProfile.findByIdAndUpdate(appointment.doctorId, {
        averageRating: Number(stats[0].avg.toFixed(1)),
        reviewCount: stats[0].count,
      });
    }

    res.status(201).json({
      success: true,
      review,
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyAppointments = async (req, res, next) => {
  try {
    const patientId = req.user._id;

    const appointments = await Appointment.find({ patientId })
      .populate('doctorId', 'name speciality clinicName')
      .sort({ date: -1, startTime: -1 })
      .lean();

    const appointmentIds = appointments.map((a) => a._id);
    const reviews = await Review.find({
      appointmentId: { $in: appointmentIds },
    })
      .select('appointmentId rating comment createdAt')
      .lean();

    const reviewMap = {};
    reviews.forEach((r) => {
      reviewMap[String(r.appointmentId)] = {
        _id: r._id,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt,
      };
    });

    const formatted = appointments.map((a) => {
      const review = reviewMap[String(a._id)] || null;
      return {
        _id: a._id,
        doctorId: a.doctorId,
        date: a.date,
        startTime: a.startTime,
        endTime: a.endTime,
        visitType: a.visitType,
        status: a.status,
        queueNumber: a.queueNumber,
        remarks: a.remarks,
        feeAmount: a.feeAmount,
        doctorNotes: a.doctorNotes,
        prescriptionText: a.prescriptionText,
        prescriptionUrl: a.prescriptionUrl,
        hasReview: Boolean(review),
        review,
      };
    });

    res.status(200).json({
      success: true,
      appointments: formatted,
    });
  } catch (err) {
    next(err);
  }
};
