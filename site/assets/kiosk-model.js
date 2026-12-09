(function (root) {
  'use strict';
  const destinations = Object.freeze([
    { id: 'seoul', name: '서울', english: 'Seoul', minutes: 35, fare: 4200 },
    { id: 'daejeon', name: '대전', english: 'Daejeon', minutes: 85, fare: 9200 },
    { id: 'dongdaegu', name: '동대구', english: 'Dongdaegu', minutes: 150, fare: 17800 },
    { id: 'busan', name: '부산', english: 'Busan', minutes: 205, fare: 24500 },
    { id: 'jeonju', name: '전주', english: 'Jeonju', minutes: 145, fare: 16800 },
    { id: 'yeosu', name: '여수엑스포', english: 'Yeosu Expo', minutes: 245, fare: 28700 }
  ]);
  function koreaClock(now = new Date()) {
    const values = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(part => [part.type, part.value]));
    return { date: `${values.year}-${values.month}-${values.day}`, minutes: Number(values.hour) * 60 + Number(values.minute) };
  }
  function addDays(date, days) {
    const value = new Date(`${date}T12:00:00Z`);
    value.setUTCDate(value.getUTCDate() + days);
    return value.toISOString().slice(0, 10);
  }
  function validDate(date, today) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const parsed = new Date(`${date}T12:00:00Z`);
    return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date && date >= today && date <= addDays(today, 30);
  }
  function createSession(today) {
    return { stage: 'configure', destination: '', date: today, passengers: 1, train: null, trains: [], paymentAttempts: 0, scenarioUsed: false };
  }
  function updateSelection(session, patch) {
    const next = { ...session, ...patch };
    next.passengers = Math.max(1, Math.min(6, Math.trunc(Number(next.passengers) || 1)));
    if (next.destination !== session.destination || next.date !== session.date || next.passengers !== session.passengers) {
      next.train = null;
      next.trains = [];
    }
    return next;
  }
  function timeLabel(minutes) {
    const dayMinutes = ((minutes % 1440) + 1440) % 1440;
    return `${String(Math.floor(dayMinutes / 60)).padStart(2, '0')}:${String(dayMinutes % 60).padStart(2, '0')}`;
  }
  function buildTrains(destinationId, date, clock) {
    const destination = destinations.find(item => item.id === destinationId);
    if (!destination || !validDate(date, clock.date)) return [];
    const first = date === clock.date ? Math.ceil((clock.minutes + 35) / 10) * 10 : 620;
    return [0, 50, 110].filter(offset => first + offset < 1440).map((offset, index) => {
      const depart = first + offset;
      const duration = destination.minutes + index * 8;
      return { id: `sample-${index + 1}`, name: `샘플 열차 ${String.fromCharCode(65 + index)}`, depart: timeLabel(depart), arrive: timeLabel(depart + duration), nextDay: depart + duration >= 1440, duration, fare: destination.fare + index * 1200 };
    });
  }
  function totalFare(session) { return session.train ? session.train.fare * session.passengers : 0; }
  function hasFutureDeparture(train, date, clock) {
    if (!train || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(train.depart) || !validDate(date, clock.date)) return false;
    const [hours, minutes] = train.depart.split(':').map(Number);
    return date > clock.date || hours * 60 + minutes > clock.minutes;
  }
  const api = Object.freeze({ destinations, koreaClock, addDays, validDate, createSession, updateSelection, buildTrains, totalFare, hasFutureDeparture });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KioskModel = api;
})(typeof window !== 'undefined' ? window : {});
