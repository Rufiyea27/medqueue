import { useEffect, useState, useCallback } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  Building2,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import api from '../../services/api';
import useAuth from '../../hooks/useAuth';

const getTodayDateString = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
};

export default function DoctorBookingPage() {
  const { id: doctorId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [doctor, setDoctor] = useState(location.state?.doctor || null);
  const [date, setDate] = useState(getTodayDateString());
  const [visitType, setVisitType] = useState('IN_CLINIC');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [remarks, setRemarks] = useState('');

  const [slotInfo, setSlotInfo] = useState({
    isWorkingDay: true,
    isHalfDay: false,
    slots: [],
  });
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Fallback: fetch doctor details if user navigated directly via URL
  useEffect(() => {
    if (doctor) return;
    api
      .get('/doctors')
      .then(({ data }) => {
        const found = (data.doctors || []).find((d) => d._id === doctorId);
        if (found) setDoctor(found);
      })
      .catch(() => {});
  }, [doctor, doctorId]);

  const fetchSlots = useCallback(async () => {
    setLoadingSlots(true);
    setSelectedSlot('');
    setError('');
    try {
      const { data } = await api.get(`/doctors/${doctorId}/slots`, {
        params: { date },
      });
      setSlotInfo({
        isWorkingDay: data.isWorkingDay,
        isHalfDay: data.isHalfDay,
        slots: data.slots || [],
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load slots for this date.');
    } finally {
      setLoadingSlots(false);
    }
  }, [doctorId, date]);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  const handleBook = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }

    if (user.role !== 'PATIENT') {
      setError('Only Patient accounts can book appointments.');
      return;
    }

    if (!selectedSlot) {
      setError('Please select an available time slot.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const { data } = await api.post('/appointments', {
        doctorId,
        date,
        startTime: selectedSlot,
        visitType,
        remarks: remarks.trim(),
      });

      navigate(`/booking-success/${data.appointment._id}`, {
        state: { appointment: data.appointment, doctor },
      });
    } catch (err) {
      const msg = err.response?.data?.message || 'Booking failed. Please try again.';
      setError(msg);
      if (err.response?.status === 409) {
        fetchSlots();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/doctors"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Doctors
      </Link>

      {/* Doctor Summary Card */}
      {doctor && (
        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
          <img
            src={
              doctor.photoUrl ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name)}&background=0d9488&color=fff`
            }
            alt={doctor.name}
            className="h-16 w-16 rounded-xl object-cover"
          />
          <div>
            <h1 className="text-xl font-bold text-slate-900">{doctor.name}</h1>
            <p className="text-sm font-medium text-teal-600">
              {doctor.speciality} • {doctor.experienceYears} yrs experience
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5" />
              {doctor.clinicName ? `${doctor.clinicName}, ` : ''}
              {doctor.address}
            </p>
          </div>
        </div>
      )}

      {/* Booking Form */}
      <form
        onSubmit={handleBook}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7"
      >
        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Step 1: Date & Visit Type */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <Calendar className="h-4 w-4 text-teal-600" />
              Select Date
            </label>
            <input
              type="date"
              min={getTodayDateString()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-800">
              Consultation Mode
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setVisitType('IN_CLINIC')}
                className={`flex items-center justify-center gap-1.5 rounded-lg border py-2.5 text-sm font-semibold transition ${
                  visitType === 'IN_CLINIC'
                    ? 'border-teal-600 bg-teal-50 text-teal-700'
                    : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Building2 className="h-4 w-4" />
                In-Clinic
              </button>

              <button
                type="button"
                onClick={() => setVisitType('VIDEO')}
                className={`flex items-center justify-center gap-1.5 rounded-lg border py-2.5 text-sm font-semibold transition ${
                  visitType === 'VIDEO'
                    ? 'border-teal-600 bg-teal-50 text-teal-700'
                    : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Video className="h-4 w-4" />
                Video Call
              </button>
            </div>
          </div>
        </div>

        {/* Step 2: Dynamic Slots */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <Clock className="h-4 w-4 text-teal-600" />
              Available Slots
            </label>
            {slotInfo.isHalfDay && (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                Half-Day Schedule
              </span>
            )}
          </div>

          {loadingSlots ? (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="h-10 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : !slotInfo.isWorkingDay ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
              Doctor is off on this date. Please select another day.
            </div>
          ) : slotInfo.slots.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
              No slots available for this date.
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
              {slotInfo.slots.map((slot) => {
                const isSelected = selectedSlot === slot.startTime;
                return (
                  <button
                    key={slot.startTime}
                    type="button"
                    disabled={!slot.isAvailable}
                    onClick={() => setSelectedSlot(slot.startTime)}
                    className={`rounded-lg border py-2 text-xs font-semibold transition ${
                      !slot.isAvailable
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through'
                        : isSelected
                          ? 'border-teal-600 bg-teal-600 text-white shadow-xs'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-teal-500 hover:text-teal-700'
                    }`}
                  >
                    {slot.startTime}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Step 3: Remarks */}
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-800">
            Reason for Visit / Remarks
          </label>
          <textarea
            rows={3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Briefly describe your symptoms or reason for visiting..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting || !selectedSlot}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CheckCircle2 className="h-4 w-4" />
          {!isAuthenticated
            ? 'Sign In to Confirm Booking'
            : submitting
              ? 'Locking Slot...'
              : `Confirm ${visitType === 'VIDEO' ? 'Video' : 'In-Clinic'} Appointment`}
        </button>
      </form>
    </div>
  );
}