const DAY_MAP = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const toHHMM = (mins) => {
  const h = String(Math.floor(mins / 60)).padStart(2, '0');
  const m = String(mins % 60).padStart(2, '0');
  return `${h}:${m}`;
};

const generateSlotsForDate = (
  doctorProfile,
  dateStr,
  bookedStartTimes = new Set(),
) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  const dayCode = DAY_MAP[dateObj.getUTCDay()];

  const schedule = doctorProfile.schedule || {};
  const workingDays = schedule.workingDays || [];
  const offDays = schedule.offDays || [];
  const duration = doctorProfile.consultationDurationMins || 15;

  if (offDays.includes(dayCode) || !workingDays.includes(dayCode)) {
    return {
      date: dateStr,
      isWorkingDay: false,
      isHalfDay: false,
      consultationDurationMins: duration,
      slots: [],
    };
  }

  const halfDay = (schedule.halfDays || []).find((h) => h.day === dayCode);
  const isHalfDay = Boolean(halfDay);

  const startStr = isHalfDay
    ? halfDay.start
    : schedule.regularHours?.start || '09:00';
  const endStr = isHalfDay
    ? halfDay.end
    : schedule.regularHours?.end || '20:00';

  const hasLunch = isHalfDay ? Boolean(halfDay.hasLunchBreak) : true;
  const lunchStartStr = isHalfDay
    ? halfDay.lunchStart
    : schedule.regularHours?.lunchStart;
  const lunchEndStr = isHalfDay
    ? halfDay.lunchEnd
    : schedule.regularHours?.lunchEnd;

  const startMins = toMinutes(startStr);
  const endMins = toMinutes(endStr);
  const lunchStartMins =
    hasLunch && lunchStartStr ? toMinutes(lunchStartStr) : null;
  const lunchEndMins = hasLunch && lunchEndStr ? toMinutes(lunchEndStr) : null;

  const slots = [];
  for (let t = startMins; t + duration <= endMins; t += duration) {
    const slotEnd = t + duration;

    if (lunchStartMins !== null && lunchEndMins !== null) {
      const overlapsLunch = t < lunchEndMins && slotEnd > lunchStartMins;
      if (overlapsLunch) continue;
    }

    const startTime = toHHMM(t);
    const endTime = toHHMM(slotEnd);

    slots.push({
      startTime,
      endTime,
      isAvailable: !bookedStartTimes.has(startTime),
    });
  }

  return {
    date: dateStr,
    isWorkingDay: true,
    isHalfDay,
    consultationDurationMins: duration,
    slots,
  };
};

module.exports = { generateSlotsForDate, toMinutes, toHHMM };
