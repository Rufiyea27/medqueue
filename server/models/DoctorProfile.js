const mongoose = require('mongoose');

const halfDaySchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
      required: true,
    },
    start: { type: String, required: true },
    end: { type: String, required: true },
    hasLunchBreak: { type: Boolean, default: false },
    lunchStart: { type: String },
    lunchEnd: { type: String },
  },
  { _id: false },
);

const doctorProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    photoUrl: { type: String, default: '' },
    speciality: { type: String, required: true, trim: true, index: true },
    experienceYears: { type: Number, required: true, default: 0 },
    clinicName: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    consultationDurationMins: { type: Number, required: true, default: 15 },
    schedule: {
      workingDays: {
        type: [String],
        default: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
      },
      offDays: {
        type: [String],
        default: ['SUN'],
      },
      regularHours: {
        start: { type: String, default: '09:00' },
        end: { type: String, default: '20:00' },
        lunchStart: { type: String, default: '13:00' },
        lunchEnd: { type: String, default: '14:00' },
      },
      halfDays: {
        type: [halfDaySchema],
        default: [
          { day: 'SAT', start: '09:00', end: '14:00', hasLunchBreak: false },
        ],
      },
    },
    averageRating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model('DoctorProfile', doctorProfileSchema);
