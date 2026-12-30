import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import {
    ArrowLeft,
    ArrowRight,
    ArrowUpRight,
    Bone,
    CalendarCheck,
    CalendarDays,
    Check,
    ChevronLeft,
    ChevronRight,
    CircleHelp,
    Clock3,
    Download,
    Eye,
    MapPin,
    ScanFace,
    Stethoscope,
    X,
} from 'lucide-react';
import {
    available,
    calendarFile,
    clinics,
    earliest,
    label,
    longDate,
    plus,
    startTime,
    times,
    today,
    valid,
    type Visit,
} from './schedule';

type Screen = 'welcome' | 'slots' | 'review' | 'booked' | 'change' | 'cancel' | 'empty';
type Props = { version: 0 | 1; artwork?: string; offline?: boolean };
const icons = [Bone, Stethoscope, ScanFace, Eye];
const example = Date.parse('2026-12-30T09:04:00+09:00');

function Brand() {
    return (
        <svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true">
            {[0, 90, 180, 270].map((a, i) => (
                <path
                    key={a}
                    transform={'rotate(' + a + ' 20 20)'}
                    fill={['#007c76', '#0fb9a5', '#03665e', '#00a496'][i]}
                    d="M18 19C8 17 6 11 10 5C14 -1 24 1 24 9C24 12 21 16 18 19Z"
                />
            ))}
            <circle cx="20" cy="20" r="4" fill="#fff" />
        </svg>
    );
}

function nextLabel(visit: Visit, first: string) {
    const { month, day } = label(visit.day);
    const when =
        visit.day === first ? '오늘' : visit.day === plus(first, 1) ? '내일' : month + '월 ' + day + '일';
    return when + ' ' + visit.time;
}

function Ticket({ visit }: { visit: Visit }) {
    const clinic = clinics[visit.dept];
    return (
        <section className="visit-ticket" aria-label="진료 일시와 장소">
            <div>
                <CalendarDays />
                {longDate(visit.day)}
            </div>
            <strong>
                <time dateTime={visit.day + 'T' + visit.time + ':00+09:00'}>{visit.time}</time>
                <small>한국 시간</small>
            </strong>
            <div>
                <MapPin />
                한봄병원 {clinic.room}
            </div>
            <div>
                <Stethoscope />
                {clinic.name} · {clinic.doctors[visit.doctor]} 선생님
            </div>
        </section>
    );
}

export default function Clinic({ version, artwork = '/assets/brand/clinic.webp', offline = false }: Props) {
    const [screen, setScreen] = useState<Screen>('welcome');
    const [saved, setSaved] = useState<Visit>(null);
    const [draft, setDraft] = useState<Visit>(null);
    const [now, setNow] = useState(0);
    const [demo, setDemo] = useState(false);
    const [week, setWeek] = useState(0);
    const [message, setMessage] = useState('');
    const [memoryOnly, setMemoryOnly] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const guide = useRef<HTMLDialogElement>(null);
    const key = 'barobom:demo:v' + version;
    const improved = version === 1;
    const modifying = !!saved && !!draft && screen !== 'booked';
    const picking = screen === 'slots' || screen === 'change';
    const place = clinics[draft?.dept ?? saved?.dept ?? 0];
    const first = today(now);
    const expired = !!saved && startTime(saved) <= now;
    const outdated = !!draft?.time && !available(draft, now, saved);
    const changeSummary = improved && modifying && (
        <p className="existing-visit">
            <Clock3 aria-hidden="true" />
            <span>
                기존 예약{' '}
                <strong>
                    {longDate(saved.day)} {saved.time} · {place.doctors[saved.doctor]}
                </strong>
            </span>
        </p>
    );

    useEffect(() => {
        const query = new URLSearchParams(location.hash.slice(1));
        const sample = query.get('screen') as Screen;
        if (
            query.get('demo') === '1' &&
            ['welcome', 'slots', 'review', 'booked', 'change', 'cancel'].includes(sample)
        ) {
            const appointment = earliest(example, 0);
            const changing = sample === 'change';
            setDemo(true);
            setNow(example);
            if (['booked', 'change', 'cancel'].includes(sample)) setSaved(appointment);
            if (['slots', 'review', 'change'].includes(sample)) {
                setDraft(changing ? earliest(example, 0, 1, appointment) : appointment);
            }
            setScreen(sample);
            return;
        }
        function restore() {
            setNow(Date.now());
            try {
                const value = JSON.parse(localStorage.getItem(key) || 'null');
                setSaved(valid(value) ? value : null);
            } catch {
                setMemoryOnly(true);
            }
        }
        restore();
        const sync = (event: StorageEvent) => {
            if (event.key !== key && event.key !== null) return;
            restore();
            setDraft(null);
            setScreen('welcome');
            setMessage('다른 탭에서 예약이 바뀌었습니다. 내 예약을 확인해 주세요.');
        };
        const timer = window.setInterval(() => setNow(Date.now()), 30000);
        window.addEventListener('storage', sync);
        return () => {
            clearInterval(timer);
            window.removeEventListener('storage', sync);
        };
    }, [key]);

    useEffect(() => {
        if (!now) return;
        const el = root.current;
        const header = el.querySelector('h1');
        header?.focus({ preventScroll: true });
        window.scrollTo(0, 0);
        if (!improved || demo || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const ctx = gsap.context(() => {
            // Leave every action usable during the transition. Only the receipt unfolds.
            if (screen === 'booked' && el.querySelector('.visit-ticket')) {
                gsap.timeline({ defaults: { ease: 'expo.out', clearProps: 'transform,opacity' } })
                    .from('.visit-ticket', { rotationX: -10, y: 8, transformOrigin: '50% 0%', duration: 0.32 })
                    .from('.confirmed', { scale: 0.6, opacity: 0.5, duration: 0.23 }, 0.08);
            } else if (screen !== 'welcome') {
                gsap.from('.content-panel', {
                    y: 6,
                    opacity: 0.82,
                    duration: 0.2,
                    ease: 'expo.out',
                    clearProps: 'transform,opacity',
                });
            }
        }, el);
        return () => ctx.revert();
    }, [screen, improved, !!now, demo]);

    function navigate(next: Screen, text = '') {
        setMessage(text);
        setScreen(next);
    }
    function storeVisit(value: Visit | null) {
        if (!demo) {
            try {
                if (value) localStorage.setItem(key, JSON.stringify(value));
                else localStorage.removeItem(key);
            } catch {
                setMemoryOnly(true);
            }
        }
        setSaved(value);
        setDraft(null);
    }
    function manage() {
        setDraft(null);
        navigate(saved ? 'booked' : 'empty');
    }
    function home() {
        setDraft(null);
        navigate('welcome');
    }
    function choose(dept: number, changing = false) {
        if (saved && !changing) return manage();
        const time = demo ? example : Date.now();
        const v = earliest(time, dept, improved ? undefined : 0, saved);
        setNow(time);
        setDraft(improved ? v : { ...v, time: '' });
        setWeek(Math.floor((Date.parse(v.day) - Date.parse(today(time))) / 604800000));
        navigate(changing ? 'change' : 'slots');
    }
    function select(day: string, doctor: number) {
        const basic = { ...draft, day, doctor };
        const time = times.find((t) => available({ ...basic, time: t }, now, saved));
        setDraft({ ...basic, time: improved && time ? time : '' });
        setMessage(time ? '' : '이날은 빈 시간이 없어요. 다른 날짜나 선생님을 선택해 주세요.');
    }
    function jump(n: number) {
        const start = plus(first, n * 7);
        setWeek(n);
        const next = Array.from({ length: 7 }, (_, i) => plus(start, i)).find((day) =>
            times.some((time) => available({ ...draft, day, time }, now, saved)),
        );
        select(next || start, draft.doctor);
    }
    function confirm() {
        const time = demo ? example : Date.now();
        setNow(time);
        if (!available(draft, time, saved)) {
            choose(draft.dept, !!saved);
            setMessage('선택한 시간이 지났습니다. 다른 시간을 골라 주세요.');
            return;
        }
        if (screen !== 'review') return navigate('review');
        storeVisit(draft);
        navigate(
            'booked',
            saved ? '시간을 변경했습니다. 저장한 달력 일정도 바꿔 주세요.' : '모의 예약을 완료했습니다.',
        );
    }
    const appointments = screen === 'booked' || screen === 'empty' || screen === 'cancel' || modifying;
    const back =
        screen === 'review'
            ? () => navigate(saved ? 'change' : 'slots')
            : screen === 'cancel' || screen === 'change'
              ? manage
              : home;

    return (
        <div
            className={'clinic-app ' + (improved ? 'modern' : 'classic')}
            ref={root}
            data-screen={screen}
            data-ready={now > 0}
            data-demo={demo}
        >
            <header className="clinic-header">
                <button className="brand" onClick={home}>
                    <Brand />
                    바로봄
                </button>
                <nav aria-label="예약 메뉴" data-appointments={appointments}>
                    <button aria-pressed={!appointments} onClick={home}>
                        진료 예약
                    </button>
                    <button aria-pressed={appointments} onClick={manage}>
                        내 예약{saved && <i />}
                    </button>
                </nav>
                <button className="help" aria-label="이용 안내" onClick={() => guide.current.showModal()}>
                    <CircleHelp />
                    <span>이용 안내</span>
                </button>
            </header>
            <main className="clinic-main">
                <section className="content-panel">
                    {screen !== 'welcome' && (
                        <button className="back" onClick={back}>
                            <ArrowLeft />
                            {screen === 'review'
                                ? '시간 다시 선택'
                                : screen === 'change' || screen === 'cancel'
                                  ? '내 예약으로'
                                  : '처음으로'}
                        </button>
                    )}
                    {screen === 'welcome' && (
                        <>
                            <h1 tabIndex={-1}>
                                {saved
                                    ? '예약이 있어요'
                                    : improved
                                      ? '어디가 불편하세요?'
                                      : '진료과를 선택하세요'}
                            </h1>
                            {saved ? (
                                <>
                                    <p>
                                        {expired
                                            ? '진료 시간이 지났어요. 지난 예약을 확인해 주세요.'
                                            : '방문 시간과 진료실을 미리 확인하세요.'}
                                    </p>
                                    <Ticket visit={saved} />
                                    <button className="primary" onClick={manage}>
                                        내 예약 확인하기 <ArrowRight />
                                    </button>
                                </>
                            ) : (
                                <>
                                    <p>
                                        {improved
                                            ? '수원 한봄병원의 가장 빠른 예약 시간이에요.'
                                            : '수원 한봄병원에서 진료과와 담당자, 진료 시간을 정해 주세요.'}
                                    </p>
                                    <div
                                        className="department-list"
                                        role="group"
                                        aria-label="진료과 선택"
                                        aria-busy={!now}
                                    >
                                        {clinics.map((c, i) => {
                                            const Icon = icons[i];
                                            const next = improved && now ? earliest(now, i) : null;
                                            return (
                                                <button
                                                    className="department"
                                                    key={c.name}
                                                    disabled={!now}
                                                    onClick={() => choose(i)}
                                                >
                                                    <i>
                                                        <Icon />
                                                    </i>
                                                    <span>
                                                        {improved ? c.area : c.name}
                                                        {improved && <small>{c.name}</small>}
                                                    </span>
                                                    {improved && (
                                                        <span className="first-time">
                                                            {next ? nextLabel(next, first) : '시간 확인 중'}
                                                        </span>
                                                    )}
                                                    <ChevronRight />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </>
                            )}
                        </>
                    )}
                    {picking && draft && (
                        <>
                            <h1 tabIndex={-1}>{modifying ? '언제로 바꿀까요?' : '언제 오실 수 있나요?'}</h1>
                            <p>
                                {place.name} · {place.room}
                            </p>
                            {changeSummary}
                            <div className="doctor-list" role="group" aria-label="담당자">
                                {place.doctors.map((doctor, i) => (
                                    <button
                                        key={doctor}
                                        aria-pressed={draft.doctor === i}
                                        onClick={() => select(draft.day, i)}
                                    >
                                        {improved && draft.doctor === i && (
                                            <Check size={17} aria-hidden="true" />
                                        )}
                                        {doctor} 선생님
                                    </button>
                                ))}
                            </div>
                            <div className="week-title">
                                <strong aria-live="polite">{longDate(draft.day)}</strong>
                                <button
                                    disabled={week === 0}
                                    aria-label="이전 주"
                                    onClick={() => jump(week - 1)}
                                >
                                    <ChevronLeft />
                                </button>
                                <button
                                    disabled={week === 3}
                                    aria-label="다음 주"
                                    onClick={() => jump(week + 1)}
                                >
                                    <ChevronRight />
                                </button>
                            </div>
                            <div className="dates" role="group" aria-label="진료 날짜">
                                {Array.from({ length: 7 }, (_, i) => {
                                    const day = plus(first, week * 7 + i);
                                    const info = label(day);
                                    const closed = !times.some((time) =>
                                        available({ ...draft, day, time }, now, saved),
                                    );
                                    return (
                                        <button
                                            key={day}
                                            aria-label={longDate(day) + (closed ? ' 예약 불가' : '')}
                                            disabled={closed}
                                            aria-pressed={draft.day === day}
                                            onClick={() => select(day, draft.doctor)}
                                        >
                                            {day === first ? '오늘' : info.weekday}
                                            <b className={info.day === 1 ? 'month-start' : undefined}>
                                                {info.day === 1 ? info.month + '/1' : info.day}
                                            </b>
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="time-grid" role="group" aria-label="진료 시간">
                                {times.map((time) => (
                                    <button
                                        key={time}
                                        aria-pressed={!outdated && time === draft.time}
                                        disabled={!available({ ...draft, time }, now, saved)}
                                        onClick={() => {
                                            setDraft({ ...draft, time });
                                            setMessage('');
                                        }}
                                    >
                                        {time}
                                    </button>
                                ))}
                            </div>
                            <div className="hint">
                                {improved && (
                                    <button onClick={() => choose(draft.dept, !!saved)}>
                                        <Clock3 />
                                        가장 빠른 시간
                                    </button>
                                )}
                                취소선은 예약 불가
                            </div>
                            <button className="primary" disabled={!draft.time || outdated} onClick={confirm}>
                                {outdated
                                    ? '다른 시간을 골라 주세요'
                                    : !draft.time
                                      ? '진료 시간을 골라 주세요'
                                      : draft.time + (modifying ? ' 변경 내용 확인' : ' 예약 내용 확인')}
                                <ArrowRight />
                            </button>
                        </>
                    )}
                    {screen === 'review' && (
                        <>
                            <h1 tabIndex={-1}>{modifying ? '변경할 시간이에요' : '예약 전 확인해 주세요'}</h1>
                            <p>
                                {modifying
                                    ? '확정할 때까지 원래 예약은 유지돼요.'
                                    : '모의 진료 일정입니다. 실제 예약은 접수되지 않아요.'}
                            </p>
                            {changeSummary}
                            <Ticket visit={draft} />
                            <button className="primary" onClick={confirm}>
                                {modifying ? '변경 확정' : '모의 예약 확정'}
                                <Check />
                            </button>
                        </>
                    )}
                    {screen === 'booked' && saved && (
                        <>
                            <h1 tabIndex={-1}>
                                <i className="confirmed">
                                    <Check />
                                </i>
                                {expired ? '지난 예약' : '내 진료 예약'}
                            </h1>
                            <Ticket visit={saved} />
                            {expired ? (
                                <button
                                    className="primary"
                                    onClick={() => {
                                        storeVisit(null);
                                        home();
                                    }}
                                >
                                    지난 기록 지우고 다시 예약
                                </button>
                            ) : (
                                <>
                                    <div className="visit-actions">
                                        <button className="primary" onClick={() => choose(saved.dept, true)}>
                                            예약 변경 <CalendarDays />
                                        </button>
                                        <button className="secondary" onClick={() => navigate('cancel')}>
                                            예약 취소
                                        </button>
                                    </div>
                                    {improved && (
                                        <button className="download" onClick={() => calendarFile(saved)}>
                                            <Download />
                                            달력 파일 저장 (.ics)
                                        </button>
                                    )}
                                </>
                            )}
                        </>
                    )}
                    {screen === 'cancel' && saved && (
                        <>
                            <h1 tabIndex={-1}>예약을 취소할까요?</h1>
                            <p>아래 모의 예약이 지워집니다. 달력에 추가한 일정은 따로 지워 주세요.</p>
                            <Ticket visit={saved} />
                            <div className="visit-actions">
                                <button className="primary" onClick={manage}>
                                    예약 유지
                                </button>
                                <button
                                    className="secondary danger"
                                    onClick={() => {
                                        storeVisit(null);
                                        navigate('empty', '예약을 취소했습니다.');
                                    }}
                                >
                                    취소 확정
                                </button>
                            </div>
                        </>
                    )}
                    {screen === 'empty' && (
                        <>
                            <h1 tabIndex={-1}>예약이 없어요</h1>
                            <p>이 브라우저에 저장된 모의 예약이 없습니다.</p>
                            <button className="primary" onClick={home}>
                                진료 예약하기 <ArrowRight />
                            </button>
                        </>
                    )}
                    <div role="status">
                        {outdated ? '선택한 시간이 지났어요. 새 시간을 선택해 주세요.' : message}
                        {memoryOnly && ' 저장소를 사용할 수 없어 이 화면에서만 유지됩니다.'}
                    </div>
                </section>
                <aside className="clinic-scene" aria-label="한봄병원 방문 안내">
                    <img
                        className="hospital-model"
                        src={artwork}
                        width="1200"
                        height="1000"
                        alt="나무와 구급차가 있는 한봄병원 모형"
                    />
                    {!improved && modifying && saved ? (
                        <div className="glass-note previous">
                            <Clock3 />
                            <span>
                                현재 예약{' '}
                                <strong>
                                    {longDate(saved.day)} {saved.time}
                                </strong>
                            </span>
                        </div>
                    ) : (
                        <div className="glass-note">
                            <CalendarCheck />
                            <span>
                                평일 09:00 ~ 17:30<small>토요일 오전 진료 · 일요일 휴진</small>
                            </span>
                        </div>
                    )}
                </aside>
            </main>
            <footer className="clinic-footer">
                <span>모의 예약입니다. 실제 병원에 접수되지 않습니다.</span>
                {!offline && (
                    <a href="/#projects">
                        한봄 디지털 발표회 <ArrowUpRight />
                    </a>
                )}
            </footer>
            <dialog ref={guide} aria-label="이용 안내">
                <button className="close" aria-label="닫기" onClick={() => guide.current.close()}>
                    <X />
                </button>
                <h2>바로봄 이용 안내</h2>
                <p>진료과와 시간을 고르고 마지막에 확정하세요. 한 번에 한 건을 체험할 수 있어요.</p>
                <p>
                    오늘부터 4주간의 예시 시간표입니다. 시간은 한국 기준이며 병원과 의료진은 가상입니다.
                    진단이나 실제 예약을 제공하지 않습니다.
                </p>
                <p>예약은 현재 브라우저에만 저장돼요. 공용 기기에서는 사용 후 내 예약에서 취소해 주세요.</p>
                <button className="primary" onClick={() => guide.current.close()}>
                    확인
                </button>
            </dialog>
        </div>
    );
}
