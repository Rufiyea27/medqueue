const DoctorProfile = require('../models/DoctorProfile');
const Appointment = require('../models/Appointment');
const { calculateDistanceKm } = require('../utils/distanceCalculator');
const { generateSlotsForDate } = require('../utils/slotGenerator');

exports.listDoctors = async (req, res, next) => {
  try {
    const {
      speciality,
      lat,
      lng,
      maxDistanceKm,
      minExperience,
      minRating,
      sortBy,
    } = req.query;

    const filter = { isActive: true };
    if (speciality) filter.speciality = { $regex: speciality, $options: 'i' };
    if (minExperience) filter.experienceYears = { $gte: Number(minExperience) };
    if (minRating) filter.averageRating = { $gte: Number(minRating) };

    const docs = await DoctorProfile.find(filter).lean();

    const userLat = lat !== undefined ? Number(lat) : undefined;
    const userLng = lng !== undefined ? Number(lng) : undefined;

    let results = docs.map((d) => {
      const distanceKm = calculateDistanceKm(
        userLat,
        userLng,
        d.location?.lat,
        d.location?.lng,
      );
      return {
        _id: d._id,
        name: d.name,
        photoUrl: d.photoUrl,
        speciality: d.speciality,
        experienceYears: d.experienceYears,
        averageRating: d.averageRating,
        reviewCount: d.reviewCount,
        clinicName: d.clinicName,
        address: d.address,
        location: d.location,
        distanceKm,
        consultationDurationMins: d.consultationDurationMins,
      };
    });

    if (maxDistanceKm && userLat !== undefined && userLng !== undefined) {
      results = results.filter(
        (d) => d.distanceKm !== null && d.distanceKm <= Number(maxDistanceKm),
      );
    }

    if (sortBy === 'distance') {
      results.sort(
        (a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
      );
    } else if (sortBy === 'experience') {
      results.sort((a, b) => b.experienceYears - a.experienceYears);
    } else if (sortBy === 'rating') {
      results.sort((a, b) => b.averageRating - a.averageRating);
    }

    res.status(200).json({
      success: true,
      count: results.length,
      doctors: results,
    });
  } catch (err) {
    next(err);
  }
};

exports.getDoctorSlots = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'date query parameter (YYYY-MM-DD) is required',
        code: 'VALIDATION_ERROR',
      });
    }

    const doctor = await DoctorProfile.findById(id).lean();
    if (!doctor || !doctor.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
        code: 'DOCTOR_NOT_FOUND',
      });
    }

    const booked = await Appointment.find({
      doctorId: id,
      date,
      status: { $ne: 'CANCELLED' },
    })
      .select('startTime')
      .lean();

    const bookedSet = new Set(booked.map((a) => a.startTime));
    const slotData = generateSlotsForDate(doctor, date, bookedSet);

    res.status(200).json({
      success: true,
      ...slotData,
    });
  } catch (err) {
    next(err);
  }
};
