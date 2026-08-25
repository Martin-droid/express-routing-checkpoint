const OPEN_HOUR = 9;
const CLOSE_HOUR = 17; // half-open interval: open at 9:00, closes at 17:00 sharp
const OPEN_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

/**
 * Reads the weekday and hour of `date` as seen in `timeZone`, using the
 * platform's own ICU data (Intl) rather than a date library. Omitting
 * `timeZone` falls back to the runtime's local zone — the simplest
 * correct behaviour ("the time of the request", as the server sees it) —
 * while still leaving a configured business timezone as a first-class,
 * explicit option, rather than an implicit assumption.
 */
function getWeekdayAndHour(date, timeZone) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    ...(timeZone ? { timeZone } : {}),
    weekday: 'short',
    hour: 'numeric',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const weekday = parts.find((p) => p.type === 'weekday').value;
  let hour = Number(parts.find((p) => p.type === 'hour').value);
  if (hour === 24) hour = 0; // some ICU implementations report midnight as "24"
  return { weekday, hour };
}

/**
 * Gate access to Monday–Friday, 9:00–17:00.
 *
 * `now` defaults to the real clock but is overridable — the only way to
 * write a deterministic test for "is it currently business hours" is to
 * not actually depend on when the test happens to run.
 */
function createWorkingHoursMiddleware({ timeZone = process.env.BUSINESS_TIMEZONE, now = () => new Date() } = {}) {
  return function workingHoursOnly(req, res, next) {
    const { weekday, hour } = getWeekdayAndHour(now(), timeZone);
    const isOpenDay = OPEN_WEEKDAYS.includes(weekday);
    const isOpenHour = hour >= OPEN_HOUR && hour < CLOSE_HOUR;

    if (isOpenDay && isOpenHour) {
      return next();
    }

    res.status(503);
    return res.render('closed', {
      title: 'Closed',
      openHour: OPEN_HOUR,
      closeHour: CLOSE_HOUR,
      weekday,
      hour,
      timeZone: timeZone || 'server local time',
    });
  };
}

module.exports = { createWorkingHoursMiddleware, OPEN_HOUR, CLOSE_HOUR, OPEN_WEEKDAYS };
