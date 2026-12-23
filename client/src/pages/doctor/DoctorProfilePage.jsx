import { useEffect, useState, useCallback } from 'react';
import {
  Save,
  Clock,
  MapPin,
  Navigation,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import api from '../../services/api';
import useGeolocation from '../../hooks/useGeolocation';
import { SPECIALITIES } from '../../utils/constants';

const ALL_DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

const DEFAULT_PROFILE = {
  name: '',
  phone: '',
  email: '',
  photoUrl: '',
  speciality: SPECIALITIES[0].name,
  experienceYears: 0,
  clinicName: '',
  address: '',
  lat: '18.5204',
  lng: '73.8567',
  consultationDurationMins: 15,
  workingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
  regularHours: {
    start: '09:00',
    end: '20:00',
    lunchStart: '13:00',
    lunchEnd: '14:00',
  },
  halfDays: [
    {
      day: 'SAT',
      start: '09:00',
      end: '14:00',
      hasLunchBreak: false,
    },
  ],
};

export default function DoctorProfilePage() {
  const { coords, loading: geoLoading, requestLocation } = useGeolocation();

  const [form, setForm] = useState(DEFAULT_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/doctor/profile');
      const p = data.profile || data.doctor || {};
      setForm({
        name: p.name || '',
        phone: p.phone || '',
        email: p.email || '',
        photoUrl: p.photoUrl || '',
        speciality: p.speciality || SPECIALITIES[0].name,
        experienceYears: p.experienceYears ?? 0,
        clinicName: p.clinicName || '',
        address: p.address || '',
        lat: String(p.location?.lat ?? '18.5204'),
        lng: String(p.location?.lng ?? '73.8567'),
        consultationDurationMins: p.consultationDurationMins || 15,
        workingDays:
          p.schedule?.workingDays?.length > 0
            ? p.schedule.workingDays
            : DEFAULT_PROFILE.workingDays,
        regularHours: {
          start: p.schedule?.regularHours?.start || '09:00',
          end: p.schedule?.regularHours?.end || '20:00',
          lunchStart: p.schedule?.regularHours?.lunchStart || '13:00',
          lunchEnd: p.schedule?.regularHours?.lunchEnd || '14:00',
        },
        halfDays: Array.isArray(p.schedule?.halfDays)
          ? p.schedule.halfDays
          : [],
      });
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    if (!coords) return;
    setForm((prev) => ({
      ...prev,
      lat: String(coords.lat.toFixed(6)),
      lng: String(coords.lng.toFixed(6)),
    }));
  }, [coords]);

  const handleField = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleRegularHour = (e) => {
    setForm((prev) => ({
      ...prev,
      regularHours: { ...prev.regularHours, [e.target.name]: e.target.value },
    }));
  };

  const toggleWorkingDay = (day) => {
    setForm((prev) => {
      const exists = prev.workingDays.includes(day);
      const nextDays = exists
        ? prev.workingDays.filter((d) => d !== day)
        : [...prev.workingDays, day];
      return { ...prev, workingDays: nextDays };
    });
  };

  const addHalfDay = () => {
    setForm((prev) => ({
      ...prev,
      halfDays: [
        ...prev.halfDays,
        { day: 'SAT', start: '09:00', end: '14:00', hasLunchBreak: false },
      ],
    }));
  };

  const updateHalfDay = (idx, key, value) => {
    setForm((prev) => ({
      ...prev,
      halfDays: prev.halfDays.map((hd, i) =>
        i === idx ? { ...hd, [key]: value } : hd
      ),
    }));
  };

  const removeHalfDay = (idx) => {
    setForm((prev) => ({
      ...prev,
      halfDays: prev.halfDays.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccessMsg('');

    const offDays = ALL_DAYS.filter((d) => !form.workingDays.includes(d));

    try {
      await api.put('/doctor/profile', {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        photoUrl: form.photoUrl.trim(),
        speciality: form.speciality,
        experienceYears: Number(form.experienceYears),
        clinicName: form.clinicName.trim(),
        address: form.address.trim(),
        location: {
          lat: Number(form.lat),
          lng: Number(form.lng),
        },
        consultationDurationMins: Number(form.consultationDurationMins),
        schedule: {
          workingDays: form.workingDays,
          offDays,
          regularHours: form.regularHours,
          halfDays: form.halfDays,
        },
      });
      setSuccessMsg('Profile and dynamic slot schedule updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 pb-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Profile & Dynamic Schedule
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Updates to your visiting hours, lunch break, or slot duration immediately shape bookable patient slots.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Personal & Professional Details */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="mb-4 text-base font-bold text-slate-900">
          Personal & Professional Details
        </h2>

        <div className="mb-5 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <img
            src={
              form.photoUrl ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(
                form.name || 'Doctor'
              )}&background=0d9488&color=fff`
            }
            alt="Doctor avatar"
            className="h-16 w-16 rounded-2xl border border-slate-200 object-cover"
          />
          <div className="w-full max-w-md">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Profile Photo URL
            </label>
            <input
              type="url"
              name="photoUrl"
              value={form.photoUrl}
              onChange={handleField}
              placeholder="https://example.com/photo.jpg"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Full Name
            </label>
            <input
              name="name"
              required
              value={form.name}
              onChange={handleField}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Email
            </label>
            <input
              type="email"
              name="email"
              required
              value={form.email}
              onChange={handleField}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Phone
            </label>
            <input
              name="phone"
              required
              value={form.phone}
              onChange={handleField}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Speciality
            </label>
            <select
              name="speciality"
              value={form.speciality}
              onChange={handleField}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            >
              {SPECIALITIES.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Experience (years)
            </label>
            <input
              type="number"
              name="experienceYears"
              min={0}
              required
              value={form.experienceYears}
              onChange={handleField}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Slot Duration (mins)
            </label>
            <select
              name="consultationDurationMins"
              value={form.consultationDurationMins}
              onChange={handleField}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            >
              <option value={5}>5 mins</option>
              <option value={10}>10 mins</option>
              <option value={15}>15 mins</option>
              <option value={20}>20 mins</option>
            </select>
          </div>
        </div>
      </section>

      {/* Clinic Address & Google Maps Coordinates */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-teal-600" />
            <h2 className="text-base font-bold text-slate-900">
              Clinic Location (Google Maps)
            </h2>
          </div>
          <button
            type="button"
            onClick={requestLocation}
            disabled={geoLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <Navigation className="h-3.5 w-3.5 text-teal-600" />
            {geoLoading ? 'Detecting...' : 'Use Current GPS'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Clinic Name
            </label>
            <input
              name="clinicName"
              required
              value={form.clinicName}
              onChange={handleField}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Address
            </label>
            <input
              name="address"
              required
              value={form.address}
              onChange={handleField}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Latitude
            </label>
            <input
              type="number"
              step="any"
              name="lat"
              required
              value={form.lat}
              onChange={handleField}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Longitude
            </label>
            <input
              type="number"
              step="any"
              name="lng"
              required
              value={form.lng}
              onChange={handleField}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Dynamic Slot Engine Schedule */}
      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-teal-600" />
          <h2 className="text-base font-bold text-slate-900">
            Visiting Hours & Slot Engine
          </h2>
        </div>

        {/* Working Days */}
        <div>
          <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            Working Days (unchecked days are marked Off)
          </label>
          <div className="flex flex-wrap gap-2">
            {ALL_DAYS.map((day) => {
              const active = form.workingDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleWorkingDay(day)}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? 'border-teal-600 bg-teal-600 text-white'
                      : 'border-slate-300 bg-slate-50 text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>

        {/* Regular Hours + Lunch Break */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Regular Start
            </label>
            <input
              type="time"
              name="start"
              value={form.regularHours.start}
              onChange={handleRegularHour}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Regular End
            </label>
            <input
              type="time"
              name="end"
              value={form.regularHours.end}
              onChange={handleRegularHour}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Lunch Break Start
            </label>
            <input
              type="time"
              name="lunchStart"
              value={form.regularHours.lunchStart}
              onChange={handleRegularHour}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Lunch Break End
            </label>
            <input
              type="time"
              name="lunchEnd"
              value={form.regularHours.lunchEnd}
              onChange={handleRegularHour}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Half-Days */}
        <div className="border-t border-slate-100 pt-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Half-Day Schedules
              </h3>
              <p className="text-xs text-slate-500">
                Override specific working days with shorter hours (e.g., Saturday 09:00–14:00, no lunch).
              </p>
            </div>
            <button
              type="button"
              onClick={addHalfDay}
              className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Half-Day
            </button>
          </div>

          {form.halfDays.length === 0 ? (
            <p className="rounded-xl bg-slate-50 px-4 py-4 text-center text-xs text-slate-500">
              No half-day overrides configured.
            </p>
          ) : (
            <div className="space-y-3">
              {form.halfDays.map((hd, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12"
                >
                  <select
                    value={hd.day}
                    onChange={(e) => updateHalfDay(idx, 'day', e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold sm:col-span-2"
                  >
                    {ALL_DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>

                  <input
                    type="time"
                    value={hd.start}
                    onChange={(e) => updateHalfDay(idx, 'start', e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:col-span-3"
                  />

                  <input
                    type="time"
                    value={hd.end}
                    onChange={(e) => updateHalfDay(idx, 'end', e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:col-span-3"
                  />

                  <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700 sm:col-span-3">
                    <input
                      type="checkbox"
                      checked={Boolean(hd.hasLunchBreak)}
                      onChange={(e) =>
                        updateHalfDay(idx, 'hasLunchBreak', e.target.checked)
                      }
                      className="h-4 w-4 accent-teal-600"
                    />
                    Include lunch
                  </label>

                  <button
                    type="button"
                    onClick={() => removeHalfDay(idx)}
                    className="inline-flex items-center justify-center rounded-lg p-2 text-red-500 hover:bg-red-50 sm:col-span-1"
                    aria-label="Remove half-day"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </form>
  );
}