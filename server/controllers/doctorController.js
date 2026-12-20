const Appointment = require('../models/Appointment');
const DoctorProfile = require('../models/DoctorProfile');
const User = require('../models/User');

exports.getDashboard = async (req, res, next) => {
  try {
    const doctorId = req.user.doctorId;
    const today = new Date().toISOString().split('T')[0];

    const [todayCompleted, totalCompleted, activeQueueCount, current] =
      await Promise.all([
        Appointment.find({ doctorId, date: today, status: 'COMPLETED' })
          .select('feeAmount')
          .lean(),
        Appointment.find({ doctorId, status: 'COMPLETED' })
          .select('feeAmount')
          .lean(),
        Appointment.countDocuments({
          doctorId,
          date: today,
          status: { $in: ['BOOKED', 'PRESENT_IN_CLINIC', 'IN_CONSULTATION'] },
        }),
        Appointment.findOne({
          doctorId,
          date: today,
          status: 'IN_CONSULTATION',
        })
          .populate('patientId', 'name')
          .lean(),
      ]);

    const todayFeesCollected = todayCompleted.reduce(
      (sum, a) => sum + (a.feeAmount || 0),
      0,
    );
    const totalFeesCollected = totalCompleted.reduce(
      (sum, a) => sum + (a.feeAmount || 0),
      0,
    );

    res.status(200).json({
      success: true,
      metrics: {
        todayFeesCollected,
        totalFeesCollected,
        todayPatientsTreated: todayCompleted.length,
        totalPatientsTreated: totalCompleted.length,
        activeQueueCount,
      },
      currentConsultation: current
        ? {
            _id: current._id,
            queueNumber: current.queueNumber,
            patientId: current.patientId?._id,
            patientName: current.patientId?.name,
            visitType: current.visitType,
            remarks: current.remarks,
          }
        : null,
    });
  } catch (err) {
    next(err);
  }
};

exports.getPatients = async (req, res, next) => {
  try {
    const doctorId = req.user.doctorId;
    const { search } = req.query;

    const grouped = await Appointment.aggregate([
      { $match: { doctorId, status: { $ne: 'CANCELLED' } } },
      {
        $group: {
          _id: '$patientId',
          totalVisits: { $sum: 1 },
          lastVisitDate: { $max: '$date' },
        },
      },
    ]);

    const ids = grouped.map((g) => g._id);
    const userFilter = { _id: { $in: ids } };
    if (search) userFilter.name = { $regex: search, $options: 'i' };

    const users = await User.find(userFilter)
      .select('name phone age sex')
      .lean();
    const visitMap = {};
    grouped.forEach((g) => {
      visitMap[String(g._id)] = g;
    });

    const patients = users.map((u) => ({
      _id: u._id,
      name: u.name,
      phone: u.phone,
      age: u.age,
      sex: u.sex,
      totalVisits: visitMap[String(u._id)]?.totalVisits || 0,
      lastVisitDate: visitMap[String(u._id)]?.lastVisitDate || null,
    }));

    res.status(200).json({ success: true, patients });
  } catch (err) {
    next(err);
  }
};

exports.getPatientById = async (req, res, next) => {
  try {
    const doctorId = req.user.doctorId;
    const patient = await User.findById(req.params.id)
      .select('name age sex phone address')
      .lean();

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
        code: 'PATIENT_NOT_FOUND',
      });
    }

    const visits = await Appointment.find({
      doctorId,
      patientId: patient._id,
      status: { $ne: 'CANCELLED' },
    })
      .sort({ date: -1, startTime: -1 })
      .lean();

    const visitHistory = visits.map((v) => ({
      appointmentId: v._id,
      date: v.date,
      remarks: v.remarks,
      doctorNotes: v.doctorNotes,
      prescriptionUrl: v.prescriptionUrl,
      prescriptionText: v.prescriptionText,
      feeAmount: v.feeAmount,
    }));

    res.status(200).json({ success: true, patient, visitHistory });
  } catch (err) {
    next(err);
  }
};

exports.getAppointments = async (req, res, next) => {
  try {
    const doctorId = req.user.doctorId;
    const { filter } = req.query;
    const today = new Date().toISOString().split('T')[0];

    const query = { doctorId };
    if (filter === 'today') query.date = today;
    else if (filter === 'upcoming') query.date = { $gte: today };
    else if (filter === 'past') query.date = { $lt: today };

    const list = await Appointment.find(query)
      .populate('patientId', 'name')
      .sort({ date: -1, startTime: 1 })
      .lean();

    const appointments = list.map((a) => ({
      _id: a._id,
      date: a.date,
      startTime: a.startTime,
      visitType: a.visitType,
      patientName: a.patientId?.name || 'Patient',
      patientTag: a.patientTag,
      status: a.status,
      feeAmount: a.feeAmount,
    }));

    res.status(200).json({ success: true, appointments });
  } catch (err) {
    next(err);
  }
};

exports.completeConsultation = async (req, res, next) => {
  try {
    const doctorId = req.user.doctorId;
    const {
      doctorNotes,
      prescriptionText,
      prescriptionUrl,
      feeAmount,
      callNext,
    } = req.body;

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

    appointment.doctorNotes = doctorNotes || '';
    appointment.prescriptionText = prescriptionText || '';
    appointment.prescriptionUrl = prescriptionUrl || '';
    appointment.feeAmount = Number(feeAmount) || 0;
    appointment.status = 'AWAITING_PAYMENT';
    await appointment.save();

    const io = req.app.get('io');
    if (io) {
      const room = `queue:${doctorId}:${appointment.date}`;
      io.to(room).emit('queue-updated', {
        doctorId,
        date: appointment.date,
        appointmentId: appointment._id,
        newStatus: 'AWAITING_PAYMENT',
        updatedAt: new Date().toISOString(),
      });

      if (callNext) {
        io.to(room).emit('call-next-patient', {
          doctorId,
          date: appointment.date,
          completedAppointmentId: appointment._id,
          message: `${req.user.name} is ready for the next patient`,
        });
      }
    }

    res.status(200).json({
      success: true,
      appointment: {
        _id: appointment._id,
        status: appointment.status,
        feeAmount: appointment.feeAmount,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getReceptionists = async (req, res, next) => {
  try {
    const receptionists = await User.find({
      role: 'RECEPTIONIST',
      assignedDoctorId: req.user.doctorId,
    })
      .select('name email phone role assignedDoctorId isActive')
      .lean();

    res.status(200).json({ success: true, receptionists });
  } catch (err) {
    next(err);
  }
};

exports.createReceptionist = async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'name, email, phone, and password are required',
        code: 'VALIDATION_ERROR',
      });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists',
        code: 'EMAIL_ALREADY_EXISTS',
      });
    }

    const receptionist = await User.create({
      name,
      email,
      phone,
      password,
      role: 'RECEPTIONIST',
      assignedDoctorId: req.user.doctorId,
    });

    res.status(201).json({
      success: true,
      receptionist: {
        _id: receptionist._id,
        name: receptionist.name,
        email: receptionist.email,
        role: receptionist.role,
        assignedDoctorId: receptionist.assignedDoctorId,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    const profile = await DoctorProfile.findById(req.user.doctorId).lean();
    res.status(200).json({ success: true, profile });
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const allowedFields = [
      'name',
      'phone',
      'email',
      'photoUrl',
      'speciality',
      'experienceYears',
      'clinicName',
      'address',
      'location',
      'consultationDurationMins',
      'schedule',
    ];

    const updates = {};
    allowedFields.forEach((f) => {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    });

    const profile = await DoctorProfile.findByIdAndUpdate(
      req.user.doctorId,
      updates,
      {
        new: true,
        runValidators: true,
      },
    );

    if (updates.name || updates.phone) {
      await User.findByIdAndUpdate(req.user._id, {
        ...(updates.name ? { name: updates.name } : {}),
        ...(updates.phone ? { phone: updates.phone } : {}),
      });
    }

    res.status(200).json({
      success: true,
      profile: {
        _id: profile._id,
        name: profile.name,
      },
    });
  } catch (err) {
    next(err);
  }
};
