// Illustrative schedules only. Each date is a civil day at the hospital in Korea.
export const clinics = [
    { area: '허리 · 관절', name: '정형외과', room: '본관 2층 203호', doctors: ['김하늘', '이현우'] },
    { area: '감기 · 발열', name: '내과', room: '본관 1층 105호', doctors: ['한봄', '윤지호'] },
    { area: '피부 · 가려움', name: '피부과', room: '별관 2층 201호', doctors: ['박서연', '최다온'] },
    { area: '눈 · 시력', name: '안과', room: '별관 3층 302호', doctors: ['정수빈', '유시온'] },
];

export type Visit = { day: string; time: string; dept: number; doctor: number };
export const times = ['09:00', '09:30', '10:30', '11:00', '11:30', '13:30', '14:00', '15:00', '16:30', '17:00'];
const dayMs = 86400000;
const korea = 9 * 3600000;

export function today(now: number) {
    return new Date(now + korea).toISOString().slice(0, 10);
}

export function plus(day: string, days: number) {
    return new Date(Date.parse(day + 'T00:00:00Z') + dayMs * days).toISOString().slice(0, 10);
}

export function label(day: string) {
    const date = new Date(day + 'T00:00:00Z');
    return {
        month: date.getUTCMonth() + 1,
        day: date.getUTCDate(),
        weekday: '일월화수목금토'[date.getUTCDay()],
    };
}

export function longDate(day: string) {
    const parts = label(day);
    return day.slice(0, 4) + '년 ' + parts.month + '월 ' + parts.day + '일 (' + parts.weekday + ')';
}

export const startTime = (v: Visit) => Date.parse(v.day + 'T' + v.time + ':00+09:00');

export function available(v: Visit, now: number, saved?: Visit) {
    const index = times.indexOf(v.time);
    const parts = label(v.day);
    if (index < 0 || startTime(v) <= now || v.day >= plus(today(now), 28)) return false;
    if (parts.weekday === '일' || (parts.weekday === '토' && index > 4)) return false;
    if (saved && saved.day === v.day && saved.time === v.time && saved.doctor === v.doctor) return false;
    // A shared clinic block (e.g. rounds) can occupy both doctors at once.
    if ((index + parts.day + v.dept * 2) % 7 < 3) return false;
    return (index + parts.day + v.dept * 3 + v.doctor * 2) % 4 !== 0;
}

export function earliest(now: number, dept: number, doctor?: number, saved?: Visit): Visit {
    for (let i = 0; i < 28; i++) {
        const day = plus(today(now), i);
        for (const time of times) {
            // Recommend a different hour first. A doctor-only change is still selectable.
            if (saved && saved.day === day && saved.time === time) continue;
            for (const person of doctor === undefined ? [0, 1] : [doctor]) {
                const v = { day, time, dept, doctor: person };
                if (available(v, now, saved)) return v;
            }
        }
    }
    throw Error('Example schedule has no free time');
}

export function valid(v: Visit | null): v is Visit {
    return (
        !!v &&
        Number.isInteger(v.dept) &&
        !!clinics[v.dept] &&
        [0, 1].includes(v.doctor) &&
        typeof v.day === 'string' &&
        /^\d{4}-\d\d-\d\d$/.test(v.day) &&
        Number.isFinite(startTime(v)) &&
        today(startTime(v)) === v.day &&
        times.includes(v.time)
    );
}

export function calendarFile(v: Visit) {
    const stamp = (ms: number) => new Date(ms).toISOString().replace(/[:-]|\.000/g, '');
    const start = startTime(v);
    const data = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Hanbom//Barobom Demo//KO',
        'BEGIN:VEVENT',
        'UID:' + start + '-demo@barobom.example',
        'DTSTAMP:' + stamp(Date.now()),
        'DTSTART:' + stamp(start),
        'DTEND:' + stamp(start + 30 * 60000),
        'SUMMARY:[체험용] 한봄병원 모의 진료',
        'LOCATION:한봄병원 ' + clinics[v.dept].room,
        'END:VEVENT',
        'END:VCALENDAR',
        '',
    ];
    const a = document.createElement('a');
    a.download = '바로봄_모의예약_' + v.day + '.ics';
    a.href = URL.createObjectURL(new Blob([data.join('\r\n')], { type: 'text/calendar;charset=utf-8' }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
