const User = require('../models/User');
const DoctorProfile = require('../models/DoctorProfile');
const Appointment = require('../models/Appointment');

exports.createDoctor = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      speciality,
      experienceYears,
      clinicName,
      address,
      location,
      consultationDurationMins,
    } = req.body;

    if (
      !name ||
      !email ||
      !phone ||
      !password ||
      !speciality ||
      !clinicName ||
      !address ||
      !location
    ) {
      return res.status(400).json({
        success: false,
        message: 'Missing required doctor fields',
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

    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: 'DOCTOR',
      address,
    });

    const doctor = await DoctorProfile.create({
      userId: user._id,
      name,
      email,
      phone,
      speciality,
      experienceYears: experienceYears || 0,
      clinicName,
      address,
      location,
      consultationDurationMins: consultationDurationMins || 15,
    });

    user.doctorId = doctor._id;
    await user.save();

    res.status(201).json({
      success: true,
      doctor: {
        _id: doctor._id,
        userId: user._id,
        name: doctor.name,
        email: doctor.email,
        speciality: doctor.speciality,
        isActive: doctor.isActive,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getDoctors = async (req, res, next) => {
  try {
    const doctors = await DoctorProfile.find().lean();
    const counts = await Appointment.aggregate([
      { $match: { status: { $ne: 'CANCELLED' } } },
      { $group: { _id: '$doctorId', totalAppointments: { $sum: 1 } } },
    ]);

    const countMap = {};
    counts.forEach((c) => {
      countMap[String(c._id)] = c.totalAppointments;
    });

    const data = doctors.map((d) => ({
      _id: d._id,
      name: d.name,
      email: d.email,
      speciality: d.speciality,
      experienceYears: d.experienceYears,
      averageRating: d.averageRating,
      totalAppointments: countMap[String(d._id)] || 0,
      isActive: d.isActive,
    }));

    res.status(200).json({ success: true, doctors: data });
  } catch (err) {
    next(err);
  }
};

exports.updateDoctorStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    const doctor = await DoctorProfile.findByIdAndUpdate(
      req.params.id,
      { isActive: Boolean(isActive) },
      { new: true },
    );

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
        code: 'DOCTOR_NOT_FOUND',
      });
    }

    await User.findByIdAndUpdate(doctor.userId, {
      isActive: Boolean(isActive),
    });

    res.status(200).json({
      success: true,
      doctor: { _id: doctor._id, isActive: doctor.isActive },
    });
  } catch (err) {
    next(err);
  }
};

exports.getAnalytics = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const dateFilter = {};
    if (from || to) {
      dateFilter.date = {};
      if (from) dateFilter.date.$gte = from;
      if (to) dateFilter.date.$lte = to;
    }

    const [
      totalDoctors,
      totalPatients,
      totalAppointments,
      completedAppointments,
      revenueAgg,
    ] = await Promise.all([
      DoctorProfile.countDocuments(),
      User.countDocuments({ role: 'PATIENT' }),
      Appointment.countDocuments(dateFilter),
      Appointment.countDocuments({ ...dateFilter, status: 'COMPLETED' }),
      Appointment.aggregate([
        { $match: { ...dateFilter, status: 'COMPLETED' } },
        {
          $group: {
            _id: '$doctorId',
            appointments: { $sum: 1 },
            revenue: { $sum: '$feeAmount' },
          },
        },
      ]),
    ]);

    const doctors = await DoctorProfile.find().select('name speciality').lean();
    const docMap = {};
    doctors.forEach((d) => {
      docMap[String(d._id)] = d;
    });

    let totalRevenue = 0;
    const revenueByDoctor = revenueAgg.map((r) => {
      totalRevenue += r.revenue;
      const doc = docMap[String(r._id)] || {};
      return {
        doctorId: r._id,
        doctorName: doc.name || 'Unknown',
        speciality: doc.speciality || '',
        appointments: r.appointments,
        revenue: r.revenue,
      };
    });

    res.status(200).json({
      success: true,
      metrics: {
        totalDoctors,
        totalPatients,
        totalAppointments,
        completedAppointments,
        totalRevenue,
      },
      revenueByDoctor,
    });
  } catch (err) {
    next(err);
  }
};
