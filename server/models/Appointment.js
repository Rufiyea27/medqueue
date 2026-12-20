const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DoctorProfile',
      required: true,
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: { type: String, required: true, index: true }, // "YYYY-MM-DD"
    startTime: { type: String, required: true }, // "09:30"
    endTime: { type: String, required: true }, // "09:45"
    visitType: {
      type: String,
      enum: ['IN_CLINIC', 'VIDEO'],
      required: true,
      default: 'IN_CLINIC',
    },
    patientTag: {
      type: String,
      enum: ['NEW_PATIENT', 'FOLLOW_UP'],
      default: 'NEW_PATIENT',
    },
    status: {
      type: String,
      enum: [
        'BOOKED',
        'PRESENT_IN_CLINIC',
        'IN_CONSULTATION',
        'AWAITING_PAYMENT',
        'COMPLETED',
        'CANCELLED',
      ],
      default: 'BOOKED',
      index: true,
    },
    queueNumber: { type: Number, required: true },
    isWalkIn: { type: Boolean, default: false },
    remarks: { type: String, trim: true, default: '' },
    cancelReason: { type: String, trim: true, default: '' },

    doctorNotes: { type: String, default: '' },
    prescriptionText: { type: String, default: '' },
    prescriptionUrl: { type: String, default: '' },

    feeAmount: { type: Number, default: 0 },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'PAID'],
      default: 'PENDING',
    },
    paymentMethod: {
      type: String,
      enum: ['CASH', 'UPI', 'CARD', 'ONLINE'],
      default: null,
    },
  },
  { timestamps: true },
);

appointmentSchema.index(
  { doctorId: 1, date: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $ne: 'CANCELLED' } },
  },
);

module.exports = mongoose.model('Appointment', appointmentSchema);
