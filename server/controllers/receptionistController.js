const Appointment = require('../models/Appointment');
const User = require('../models/User');
const DoctorProfile = require('../models/DoctorProfile');
const { toMinutes, toHHMM } = require('../utils/slotGenerator');

const formatItem = (a) => ({
  _id: a._id,
  queueNumber: a.queueNumber,
  startTime: a.startTime,
  visitType: a.visitType,
  patientName: a.patientId?.name || 'Walk-in Patient',
  patientTag: a.patientTag,
  status: a.status,
  isWalkIn: a.isWalkIn,
  feeAmount: a.feeAmount,
});

exports.getTodayAppointments = async (req, res, next) => {
  try {
    const doctorId = req.user.assignedDoctorId;
    const date = req.query.date || new Date().toISOString().split('T')[0];

    const list = await Appointment.find({
      doctorId,
      date,
      status: { $ne: 'CANCELLED' },
    })
      .populate('patientId', 'name phone age sex')
      .sort({ queueNumber: 1 })
      .lean();

    const ongoing = [];
    const inClinic = [];
    const video = [];
    const awaitingPayment = [];
    const completed = [];

    list.forEach((a) => {
      const item = formatItem(a);
      if (a.status === 'IN_CONSULTATION') ongoing.push(item);
      else if (a.status === 'AWAITING_PAYMENT') awaitingPayment.push(item);
      else if (a.status === 'COMPLETED') completed.push(item);
      else if (a.visitType === 'VIDEO') video.push(item);
      else inClinic.push(item);
    });

    res.status(200).json({
      success: true,
      date,
      ongoing,
      inClinic,
      video,
      awaitingPayment,
      completed,
    });
  } catch (err) {
    next(err);
  }
};

exports.addWalkIn = async (req, res, next) => {
  try {
    const doctorId = req.user.assignedDoctorId;
    const { name, phone, age, sex, address, remarks, startTime } = req.body;
    const date = new Date().toISOString().split('T')[0];

    if (!name || !phone || !startTime) {
      return res.status(400).json({
        success: false,
        message: 'name, phone, and startTime are required',
        code: 'VALIDATION_ERROR',
      });
    }

    let patient = await User.findOne({ phone, role: 'PATIENT' });
    if (!patient) {
      patient = await User.create({
        name,
        email: `walkin_${Date.now()}@medqueue.local`,
        phone,
        password: `WalkIn@${Date.now()}`,
        role: 'PATIENT',
        age,
        sex,
        address,
      });
    }

    const doctor = await DoctorProfile.findById(doctorId);
    const endTime = toHHMM(
      toMinutes(startTime) + (doctor?.consultationDurationMins || 15),
    );

    const last = await Appointment.findOne({ doctorId, date })
      .sort({ queueNumber: -1 })
      .select('queueNumber')
      .lean();
    const queueNumber = last ? last.queueNumber + 1 : 1;

    const appointment = await Appointment.create({
      doctorId,
      patientId: patient._id,
      date,
      startTime,
      endTime,
      visitType: 'IN_CLINIC',
      patientTag: 'NEW_PATIENT',
      status: 'PRESENT_IN_CLINIC',
      queueNumber,
      isWalkIn: true,
      remarks: remarks || '',
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`queue:${doctorId}:${date}`).emit('new-walk-in', {
        doctorId,
        date,
        appointment: {
          _id: appointment._id,
          queueNumber: appointment.queueNumber,
          patientName: patient.name,
          isWalkIn: true,
        },
      });
    }

    res.status(201).json({
      success: true,
      appointment: {
        _id: appointment._id,
        queueNumber: appointment.queueNumber,
        startTime: appointment.startTime,
        visitType: appointment.visitType,
        patientTag: appointment.patientTag,
        status: appointment.status,
        isWalkIn: appointment.isWalkIn,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status, paymentMethod } = req.body;
    const doctorId = req.user.assignedDoctorId;

    const appointment = await Appointment.findOne({
      _id: req.params.id,
      doctorId,
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
        code: 'NOT_FOUND',
      });
    }

    appointment.status = status;
    if (status === 'COMPLETED') {
      appointment.paymentStatus = 'PAID';
      if (paymentMethod) appointment.paymentMethod = paymentMethod;
    }

    await appointment.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`queue:${doctorId}:${appointment.date}`).emit('queue-updated', {
        doctorId,
        date: appointment.date,
        currentlyServingToken:
          status === 'IN_CONSULTATION' ? appointment.queueNumber : undefined,
        appointmentId: appointment._id,
        newStatus: appointment.status,
        updatedAt: new Date().toISOString(),
      });
    }

    res.status(200).json({
      success: true,
      appointment: {
        _id: appointment._id,
        status: appointment.status,
        paymentStatus: appointment.paymentStatus,
      },
    });
  } catch (err) {
    next(err);
  }
};
