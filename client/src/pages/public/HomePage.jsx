import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  Video,
  ArrowRight,
  Stethoscope,
  ShieldCheck,
} from 'lucide-react';
import { SPECIALITIES } from '../../utils/constants';

const SERVICES = [
  {
    icon: CalendarCheck,
    title: 'Instant Slot Booking',
    desc: 'Pick a doctor, choose In-Clinic or Video, and lock your exact slot with zero double-booking.',
  },
  {
    icon: Clock,
    title: 'Live Clinic Queue',
    desc: 'Track your exact token number in real time from home—plus mini-games while you wait.',
  },
  {
    icon: Video,
    title: 'In-Clinic & Video Care',
    desc: 'Switch seamlessly between physical visits and remote video consultations.',
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-teal-50/80 to-slate-50 px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-teal-700 shadow-xs">
            <ShieldCheck className="h-4 w-4" />
            Smart Clinic Queue & Verified Doctors
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Skip the Waiting Room.{' '}
            <span className="text-teal-600">Track Your Turn Live.</span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
            Book verified specialists near you, choose in-clinic or video consultations, and watch
            your live queue number update in real time.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/doctors"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 sm:w-auto"
            >
              Find a Doctor
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/register"
              className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
            >
              Create Patient Account
            </Link>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {SERVICES.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-teal-200 hover:shadow-sm"
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Specialities Grid */}
      <section className="mx-auto max-w-7xl px-4 pt-4 pb-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Browse by Speciality</h2>
            <p className="mt-1 text-sm text-slate-600">
              Select a speciality to filter doctors by distance, experience, and ratings.
            </p>
          </div>
          <Link
            to="/doctors"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-600 hover:underline"
          >
            View all doctors
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SPECIALITIES.map((spec) => (
            <Link
              key={spec.name}
              to={`/doctors?speciality=${encodeURIComponent(spec.name)}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-teal-500 hover:shadow-sm"
            >
              <div>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-teal-600 transition group-hover:bg-teal-600 group-hover:text-white">
                  <Stethoscope className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-slate-900 group-hover:text-teal-700">
                  {spec.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {spec.description}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-600">
                Explore doctors <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}