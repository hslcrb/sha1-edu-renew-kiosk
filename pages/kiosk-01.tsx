import Head from 'next/head';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as model from '../src/kiosk/model';
import type { Stage, Session } from '../src/kiosk/model';
type DialogInfo = { title: string; body: ReactNode; confirm?: () => void };
const money = (value: number) => value.toLocaleString('ko-KR') + '원';
function dateLabel(value: string, long = false) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '날짜 선택';
  const date = new Date(value + 'T12:00:00Z');
  if (Number.isNaN(date.valueOf())) return '날짜 선택';
  const day = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', weekday: 'short' }).format(date);
  const label = Number(value.slice(5, 7)) + '월 ' + Number(value.slice(8, 10)) + '일 (' + day + ')';
  return long ? value.slice(0, 4) + '년 ' + label : label;
}
function Arrow() {
  return (
    <svg className="journey-arrow" aria-hidden="true" viewBox="0 0 60 24" fill="none">
      <path
        d="M2 12h54m-8-8 8 8-8 8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function BackIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path
        d="M19 12H5m6-6-6 6 6 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function InfoIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
      <path d="M12 10v7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="12" cy="7" r="1" fill="currentColor" />
    </svg>
  );
}
function Heading({ title, description }: { title: string; description: ReactNode }) {
  return (
    <header className="screen-header">
      <h1 id="screen-title" tabIndex={-1}>
        {title}
      </h1>
      <p className="screen-intro">{description}</p>
    </header>
  );
}
function BackButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button className="back-button" type="button" onClick={onClick}>
      <BackIcon />
      {children}
    </button>
  );
}
function Status({
  title,
  description,
  tone,
  children,
}: {
  title: string;
  description: ReactNode;
  tone: 'loading' | 'warning' | 'success';
  children?: ReactNode;
}) {
  return (
    <div className="status-screen">
      {tone === 'loading' ? (
        <div className="processing-ring" aria-hidden="true" />
      ) : (
        <div className={'status-symbol ' + tone} aria-hidden="true">
          <svg viewBox="0 0 48 48" fill="none">
            {tone === 'success' ? (
              <path
                d="m11 24 9 9 18-19"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <>
                <path d="M24 12v16" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                <circle cx="24" cy="36" r="2.2" fill="currentColor" />
              </>
            )}
          </svg>
        </div>
      )}
      <h1 id="screen-title" tabIndex={-1}>
        {title}
      </h1>
      <p className="screen-intro">{description}</p>
      {children}
    </div>
  );
}
// Simple blue-ink station stamps. Keep the city name as the accessible label.
const landmarks: Record<string, string> = {
  seoul:
    'M3 60Q15 44 28 50Q40 42 50 54L60 50L77 60M28 49L30 24H35L37 47M28 24L26 18H39L37 24ZM32.5 18V3M30 11H35M26 21H39M51 54L53 31H61V50M65 52V40H71V55M9 54V39H16V50M16 46V34H22V49M55 31V27H59V31',
  daejeon:
    'M8 59L24 48L30 34H40L46 48L57 59M30 34L25 30L29 25H41L45 30L40 34M33 25V18H37V25M35 18V5M27 30H43M22 56L35 40L48 56M46 59Q60 19 75 59M49 59Q60 28 72 59M52 50V59M60 43V59M68 50V59M3 54H15',
  dongdaegu:
    'M3 59Q9 44 24 51L36 59M19 49Q30 37 43 45L53 53M44 46L47 27L43 21H58L54 27L57 47M47 27H54M45 24H56M48 21V14H53V21M50.5 14V4M37 59Q53 38 65 51L77 59M10 51V36H17V50M65 51V38H71V55M62 47V30H65V40',
  busan:
    'M3 52H77M3 47Q11 43 18 19Q40 72 62 19Q69 44 77 47M17 59V18H21V59M59 59V18H63V59M26 34V52M33 42V52M40 45V52M47 42V52M54 34V52M10 42V52M70 43V52M4 56H12M25 58H32M45 57H55M65 55H77M5 34V25H10V31M68 31V20H74V37',
  jeonju:
    'M10 56H70M15 56V41H65V56M5 33Q24 36 40 25Q56 36 75 33L67 41H13ZM18 22Q32 21 40 12Q48 21 62 22L59 26H21ZM40 12V8M22 33V26M58 33V26M21 56V41M29 56V41M34 56V50A6 6 0 0 1 46 50V56M51 56V41M59 56V41M5 59H75M12 37H68',
  yeosu:
    'M6 58Q13 54 19 58T32 58M38 58Q44 54 50 58T63 58T76 58M33 54A17 17 0 1 1 58 54M36 51A13 13 0 1 1 55 51M10 51L14 30H21L25 51M12 30V26H23V30ZM14 26V19H21V26M12 19L17.5 14L23 19M17.5 14V10M12 39H22M11 43H24M4 52H27M63 53Q67 42 75 46',
};
function Stamp({ id }: { id: string }) {
  return (
    <svg className="stamp" aria-hidden="true" viewBox="0 0 80 65">
      <circle cx="41" cy="38" r="27" fill="currentColor" opacity=".08" />
      <circle
        cx={['seoul', 'daejeon', 'yeosu'].includes(id) ? 54 : 21}
        cy="15"
        r="7"
        fill="currentColor"
        opacity=".24"
      />
      <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
        <path d="M5 60H75M17 64H27M31 64H64" />
        <path d={landmarks[id]} />
      </g>
    </svg>
  );
}

// The view through a train window. Changing the route sends the train out again.
function RailWindow({ run }: { run: boolean }) {
  return (
    <svg aria-hidden="true" className={'rail-window' + (run ? ' rail-run' : '')} viewBox="0 0 420 150" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="alpine-sky" x2="0" y2="1">
          <stop stopColor="#084481" />
          <stop offset=".55" stopColor="#4299db" />
          <stop offset="1" stopColor="#c7f6f9" />
        </linearGradient>
        <linearGradient id="alpine-cloud" x2="0" y2="1">
          <stop stopColor="#cbeffb" />
          <stop offset="1" stopColor="#70b3de" />
        </linearGradient>
        <path id="pine" d="M0 0L-5 14H-3L-9 26H-5L-12 38H12L5 26H9L3 14H5Z" />
      </defs>
      <path fill="url(#alpine-sky)" d="M0 0H420V150H0Z" />
      <circle cx="321" cy="44" r="32" fill="#d1f3ff" opacity=".17" />
      <circle cx="321" cy="44" r="25" fill="#ffefbf" />
      <g fill="#fff">
        {[
          [19, 16],
          [48, 31],
          [85, 11],
          [119, 33],
          [181, 23],
          [217, 14],
          [282, 10],
          [355, 18],
          [399, 31],
          [261, 39],
          [224, 47],
          [72, 41],
        ].map(([x, y], i) => (
          <circle key={x} cx={x} cy={y} r={i % 3 === 2 ? 1.6 : 1} opacity=".85" />
        ))}
        <path d="M66 12L68 19L75 21L68 23L66 30L64 23L57 21L64 19Z M251 9L252 14L257 15L252 16L251 21L250 16L245 15L250 14Z" />
      </g>
      <path
        fill="url(#alpine-cloud)"
        d="M0 63L52 53L90 64L145 28L162 42L176 37L226 72L260 50L306 62L349 42L420 68V150H0Z"
      />
      <path
        fill="#e9fcff"
        d="M100 58L145 28L162 42L176 37L211 62L173 47L168 54L145 36L134 49L129 45Z M322 54L349 42L378 52L351 48L349 53L342 49Z"
      />
      <path
        fill="#347fc0"
        d="M0 37L25 43L91 83L134 67L166 75L200 62L246 66L269 80L340 56L383 43L420 58V150H0Z"
      />
      <path fill="#1e609d" d="M0 42Q62 73 111 93T244 86Q333 69 376 41L420 23V150H0Z" />
      <path fill="#88c4ea" d="M51 135L161 115L296 129L374 150H29Z" />
      <g fill="#164875">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <path
            key={i}
            transform={'translate(' + i * 56 + ',104)'}
            d="M0 0H56V46H51V33A23 23 0 0 0 5 33V46H0Z"
          />
        ))}
        <path d="M0 100H420V106H0Z" />
      </g>
      <path stroke="#b9e5f7" strokeWidth="2" d="M0 101H420" />
      <g className="express">
        <path fill="#eefaff" d="M-396 76H268Q300 76 336 94Q342 98 335 99H-396Z" />
        <path fill="#123d7a" d="M-396 81H264V91H-396Z M278 80Q306 81 324 89L311 90Q299 89 278 80Z" />
        <path fill="#096cc7" d="M-396 93H276Q292 93 304 89Q306 93 334 95L337 98H-396Z" />
        {Array.from({ length: 7 }, (_, i) => (
          <g key={i} transform={'translate(' + (i * 92 - 378) + ',0)'}>
            {Array.from({ length: 6 }, (_, j) => (
              <rect
                key={j}
                x={j * 12}
                y="83"
                width="9"
                height="6"
                rx="1.5"
                fill={j === 2 ? '#ffd88e' : '#fff6cd'}
              />
            ))}
            <rect x="74" y="78" width="8" height="19" rx="1" stroke="#A2BEDB" fill="#f7fbff" />
            <path stroke="#0f396a" strokeWidth="3" d="M86 76V99" />
          </g>
        ))}
        <path fill="#fff3a6" d="M329 93L349 92L370 95H331Z" />
      </g>
      <g fill="#092e56">
        <path d="M0 107L88 144L125 150H0Z M420 97L343 143L303 150H420Z" />
        {[
          [6, 53, 2],
          [24, 84, 1.2],
          [46, 92, 1.2],
          [71, 117, 0.8],
          [354, 119, 0.8],
          [375, 83, 1.4],
          [397, 75, 1.4],
          [416, 51, 1.7],
        ].map(([x, y, s]) => (
          <use key={x} href="#pine" transform={'translate(' + x + ',' + y + ') scale(' + s + ')'} />
        ))}
      </g>
    </svg>
  );
}

export default function Korail() {
  const [onlinePage, setOnlinePage] = useState(false);
  const [moving, setMoving] = useState(false);
  const [session, setSession] = useState<Session>(() => model.createSession(''));
  const current = useRef(session),
    [today, setToday] = useState(''),
    [large, setLarge] = useState(false),
    [announcement, setAnnouncement] = useState(''),
    [dialogInfo, setDialogInfo] = useState<DialogInfo | null>(null);
  const scenario = useRef(''),
    timers = useRef(new Set<ReturnType<typeof setTimeout>>()),
    generation = useRef(0),
    dialog = useRef<HTMLDialogElement>(null),
    dialogOrigin = useRef<HTMLElement | null>(null),
    screen = useRef<HTMLElement>(null),
    lastStage = useRef<Stage>('configure');
  const update = (next: Session) => {
    current.current = next;
    setSession(next);
  };
  const pending = (s: Session) =>
    ['payment_pending', 'fulfillment_pending', 'result_pending'].includes(s.stage);
  const selected = model.destinations.find((d) => d.id === session.destination);
  const train = session.train;
  const go = (stage: Stage, patch: Partial<Session> = {}) =>
    update({ ...current.current, ...patch, stage });
  const later = (callback: () => void, delay: number) => {
    const token = generation.current;
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      if (token === generation.current) callback();
    }, delay);
    timers.current.add(timer);
  };
  const clear = () => {
    generation.current++;
    timers.current.forEach(clearTimeout);
    timers.current.clear();
  };
  useEffect(() => {
    const c=model.koreaClock();setToday(c.date);update(model.createSession(c.date));
    setOnlinePage(!!document.getElementById('__next'));
    const q = new URLSearchParams(location.search).get('scenario') || '';
    scenario.current = ['empty', 'payment-failed', 'payment-unknown', 'print-error'].includes(q) ? q : '';
    return clear;
  }, []);
  useEffect(() => {
    document.body.dataset.stage = session.stage;
    document.body.dataset.paymentAttempts = String(session.paymentAttempts);
    if (lastStage.current !== session.stage) {
      lastStage.current = session.stage;
      const title = screen.current?.querySelector<HTMLElement>('#screen-title');
      title?.focus({ preventScroll: true });
      setAnnouncement(title?.textContent || '');
      if (screen.current && screen.current.getBoundingClientRect().top < 0)
        screen.current.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  }, [session.stage, session.paymentAttempts]);
  useEffect(() => {
    document.body.classList.toggle('large-type', large);
    return () => document.body.classList.remove('large-type');
  }, [large]);
  useEffect(() => {
    if (dialogInfo && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [dialogInfo]);
  const showDialog = (title: string, body: ReactNode, confirm?: () => void) => {
    dialogOrigin.current = document.activeElement as HTMLElement;
    setDialogInfo({ title, body, confirm });
  };
  const closeDialog = () => dialog.current?.close();
  const reset = () => {
    clear();
    setMoving(false);
    const date = model.koreaClock().date;
    setToday(date);
    update(model.createSession(date));
    setLarge(false);
    setAnnouncement('새로운 여정을 시작합니다. 이전 선택을 모두 지웠습니다.');
  };
  function checkSelection(requireFuture = false) {
    const s = current.current,
      c = model.koreaClock();
    setToday(c.date);
    if (!model.destinations.some((d) => d.id === s.destination) || !model.validDate(s.date, c.date)) {
      update({ ...model.updateSelection(s, { date: c.date }), stage: 'configure' });
      showDialog(
        '일정을 다시 확인해 주세요',
        <p>한국 날짜가 바뀌었거나 선택한 날짜가 유효하지 않습니다. 여행 날짜를 다시 선택해 주세요.</p>,
      );
      return false;
    }
    if (requireFuture && !model.hasFutureDeparture(s.train, s.date, c)) {
      const trains = model.buildTrains(s.destination, s.date, c);
      go(trains.length ? 'options' : 'empty', { train: null, trains });
      showDialog(
        '열차를 다시 선택해 주세요',
        <p>
          선택한 열차의 출발 시간이 지났습니다. 현재 시각으로 예시 시간표를 다시 조회했어요. 다른 열차를
          선택해 주세요.
        </p>,
      );
      return false;
    }
    return true;
  }
  function loadTrains() {
    if (!checkSelection()) return;
    const s = current.current;
    let trains = model.buildTrains(s.destination, s.date, model.koreaClock());
    const empty = scenario.current === 'empty' && !s.scenarioUsed;
    if (empty) trains = [];
    go(trains.length ? 'options' : 'empty', { train: null, trains, scenarioUsed: s.scenarioUsed || empty });
  }
  function fulfill() {
    go('fulfillment_pending');
    later(() => {
      const s = current.current;
      if (scenario.current === 'print-error' && !s.scenarioUsed) go('print_error', { scenarioUsed: true });
      else go('complete');
    }, 850);
  }
  function pay() {
    const s = current.current;
    if (!['review', 'payment_failed'].includes(s.stage) || !s.train || !checkSelection(true)) return;
    go('payment_pending', { paymentAttempts: s.paymentAttempts + 1 });
    later(() => {
      const v = current.current;
      if (scenario.current === 'payment-failed' && !v.scenarioUsed)
        go('payment_failed', { scenarioUsed: true });
      else if (scenario.current === 'payment-unknown' && !v.scenarioUsed)
        go('payment_unknown', { scenarioUsed: true });
      else fulfill();
    }, 850);
  }
  function datePicked(date: string) {
    update(model.updateSelection(current.current, { date }));
    setAnnouncement(
      model.validDate(date, model.koreaClock().date)
        ? dateLabel(date, true) + ' 선택'
        : '오늘부터 30일 뒤까지의 날짜를 선택해 주세요.',
    );
  }
  function primary() {
    const s = current.current;
    if (pending(s)) return;
    switch (s.stage) {
      case 'configure':
        loadTrains();
        break;
      case 'options':
        if (s.train && checkSelection(true)) go('review');
        break;
      case 'review':
      case 'payment_failed':
        pay();
        break;
      case 'empty':
        go('configure');
        break;
      case 'payment_unknown':
        go('result_pending');
        later(fulfill, 850);
        break;
      case 'print_error':
        fulfill();
        break;
      case 'complete':
        reset();
        break;
    }
  }
  const valid = !!selected && !!today && model.validDate(session.date, today);
  const actions: Record<Stage, { text: string; disabled: boolean; hint: string }> = {
    configure: {
      text: '열차 조회',
      disabled: !valid,
      hint: !selected
        ? '도착역을 선택해 주세요.'
        : !valid
          ? '선택할 수 있는 날짜를 확인해 주세요.'
          : dateLabel(session.date) + ' · 일반 ' + session.passengers + '명',
    },
    options: {
      text: '선택 내용 확인',
      disabled: !train,
      hint: train ? '선택한 열차와 운임을 확인해요.' : '원하는 열차를 선택해 주세요.',
    },
    review: { text: '모의 결제·발권', disabled: false, hint: '실제 결제 없이 발권을 체험해요.' },
    empty: { text: '여정 다시 선택', disabled: false, hint: '날짜나 도착역을 바꿔 보세요.' },
    payment_failed: { text: '다시 모의 결제', disabled: false, hint: '실제 결제는 발생하지 않아요.' },
    payment_unknown: { text: '결과 확인하기', disabled: false, hint: '새로운 결제를 요청하지 않아요.' },
    print_error: { text: '발권 다시 확인', disabled: false, hint: '결제는 다시 진행하지 않아요.' },
    complete: { text: '새로 시작하기', disabled: false, hint: '선택한 내용을 지우고 처음으로 돌아가요.' },
    payment_pending: { text: '처리 중', disabled: true, hint: '잠시만 기다려 주세요.' },
    result_pending: { text: '처리 중', disabled: true, hint: '잠시만 기다려 주세요.' },
    fulfillment_pending: { text: '처리 중', disabled: true, hint: '잠시만 기다려 주세요.' },
  };
  const action = actions[session.stage],
    step =
      session.stage === 'configure'
        ? 0
        : ['options', 'empty'].includes(session.stage)
          ? 1
          : session.stage === 'complete'
            ? 3
            : 2;
  function content() {
    switch (session.stage) {
      case 'configure':
        return (
          <>
            <Heading title="어디로 떠나세요?" description="수원역에서 출발할 여정을 골라 주세요." />
            <fieldset className="destination-fieldset">
              <legend>도착역 선택</legend>
              <div className="station-grid">
                {model.destinations.map((station) => (
                  <button
                    key={station.id}
                    type="button"
                    className="station-button"
                    data-station={station.id}
                    aria-label={station.name}
                    aria-pressed={session.destination === station.id}
                    onClick={() => {
                      setMoving(true);
                      update(model.updateSelection(current.current, { destination: station.id }));
                      setAnnouncement(station.name + ' 도착역을 선택했습니다.');
                    }}
                  >
                    <Stamp id={station.id} />
                    <strong>{station.name}</strong>
                    <small>{station.english}</small>
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="trip-options">
              <div>
                <label className="field-label" htmlFor="travel-date">
                  가는 날
                </label>
                <div className="date-entry">
                  <div className="quick-days">
                    {['오늘', '내일'].map((label, i) => {
                      const value = today ? model.addDays(today, i) : '';
                      return (
                        <button
                          key={label}
                          type="button"
                          aria-pressed={!!value && value === session.date}
                          disabled={!today}
                          onClick={() => datePicked(value)}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    id="travel-date"
                    className="date-input"
                    type="date"
                    min={today || undefined}
                    max={today ? model.addDays(today, 30) : undefined}
                    value={session.date}
                    required
                    aria-describedby="date-note"
                    onChange={(e) => datePicked(e.target.value)}
                  />
                </div>
                <span id="date-note" className="field-note">
                  오늘부터 30일 뒤까지 선택할 수 있어요.
                </span>
              </div>
              <div>
                <span id="passenger-label" className="field-label">
                  인원
                </span>
                <div className="counter" role="group" aria-labelledby="passenger-label">
                  {[-1, 0, 1].map((change) =>
                    change === 0 ? (
                      <output key={0} id="passengers-value" tabIndex={-1} aria-live="polite">
                        {session.passengers}
                        <span>명</span>
                      </output>
                    ) : (
                      <button
                        key={change}
                        className="counter-button"
                        type="button"
                        data-count={change}
                        aria-label={change < 0 ? '인원 줄이기' : '인원 늘리기'}
                        disabled={change < 0 ? session.passengers === 1 : session.passengers === 6}
                        onClick={() => {
                          const next = model.updateSelection(current.current, {
                            passengers: current.current.passengers + change,
                          });
                          update(next);
                          setAnnouncement('인원 ' + next.passengers + '명');
                          if (next.passengers === 1 || next.passengers === 6)
                            requestAnimationFrame(() =>
                              document.getElementById('passengers-value')?.focus({ preventScroll: true }),
                            );
                        }}
                      >
                        {change < 0 ? '−' : '+'}
                      </button>
                    ),
                  )}
                </div>
                <span className="field-note">일반 승차권, 최대 6명</span>
              </div>
            </div>
          </>
        );
      case 'options':
        return (
          <>
            <Heading title="어떤 열차를 타실까요?" description="원하는 출발 시간을 골라 주세요." />
            <p className="selection-strip">
              <strong>수원 → {selected?.name}</strong>
              <span className="strip-divider" aria-hidden="true" />
              <span>{dateLabel(session.date)}</span>
              <span>일반 {session.passengers}명</span>
            </p>
            <div className="train-list" role="group" aria-label="예시 열차 선택">
              {session.trains.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="train-option"
                  data-train={t.id}
                  aria-pressed={train?.id === t.id}
                  aria-label={
                    t.name +
                    ', ' +
                    t.depart +
                    ' 출발, ' +
                    t.arrive +
                    ' 도착' +
                    (t.nextDay ? ' 다음 날' : '') +
                    ', 1명 ' +
                    money(t.fare)
                  }
                  onClick={() => {
                    update({ ...current.current, train: t });
                    setAnnouncement(t.name + ', ' + t.depart + ' 출발을 선택했습니다.');
                  }}
                >
                  <div>
                    <div className="train-name">
                      <span>{t.name}</span>
                      <span className="train-tag">예시</span>
                    </div>
                    <div className="train-times">
                      <strong>{t.depart}</strong>
                      <span className="time-connector">
                        {t.duration >= 60 ? Math.floor(t.duration / 60) + '시간 ' : ''}
                        {t.duration % 60}분
                      </span>
                      <span className="arrival-label">
                        <strong>{t.arrive}</strong>
                        {t.nextDay && <small>다음 날</small>}
                      </span>
                    </div>
                  </div>
                  <div className="train-price">
                    <strong>{money(t.fare)}</strong>
                    <span>{train?.id === t.id ? '✓ 선택됨 · ' : ''}1명 기준</span>
                  </div>
                </button>
              ))}
            </div>
            <BackButton onClick={() => go('configure')}>여정 다시 선택</BackButton>
          </>
        );
      case 'review':
        return (
          <>
            <Heading
              title="선택한 내용을 확인해 주세요"
              description="날짜, 인원, 운임을 한 번 더 살펴보세요."
            />
            <div className="review-ticket">
              <div className="ticket-route">
                <div>
                  <small>출발역</small>
                  <strong>수원</strong>
                </div>
                <Arrow />
                <div>
                  <small>도착역</small>
                  <strong>{selected?.name}</strong>
                </div>
              </div>
              <dl className="ticket-details">
                <div>
                  <dt>가는 날</dt>
                  <dd>{dateLabel(session.date)}</dd>
                </div>
                <div>
                  <dt>인원</dt>
                  <dd>일반 {session.passengers}명</dd>
                </div>
                <div>
                  <dt>예시 열차</dt>
                  <dd>{train?.name}</dd>
                </div>
                <div>
                  <dt>출발 / 도착</dt>
                  <dd>
                    {train?.depart} / {train?.arrive}
                    {train?.nextDay ? ' (다음 날)' : ''}
                  </dd>
                </div>
              </dl>
              <div className="ticket-total">
                <span>총 예시 운임</span>
                <strong>{money(model.totalFare(session))}</strong>
              </div>
            </div>
            <p className="review-note">
              <InfoIcon />
              <span>
                카드 정보 없이 구매 과정을 체험합니다.
                <br />
                실제 결제와 승차권 발권은 이루어지지 않습니다.
              </span>
            </p>
            <BackButton onClick={() => go('options')}>다른 열차 선택</BackButton>
          </>
        );
      case 'empty':
        return (
          <Status
            title="선택할 수 있는 열차가 없어요"
            description="다른 날짜나 도착역을 선택해 주세요."
            tone="warning"
          >
            <p className="status-note">
              이 화면은 예시 시간표를 사용합니다.
              <br />
              실제 열차의 운행 여부를 뜻하지 않습니다.
            </p>
          </Status>
        );
      case 'payment_pending':
        return (
          <Status
            title="모의 결제 중이에요"
            description={
              <>
                잠시만 기다려 주세요.
                <br />
                실제 요금은 청구되지 않습니다.
              </>
            }
            tone="loading"
          />
        );
      case 'result_pending':
        return (
          <Status
            title="모의 결제 결과를 확인해요"
            description={
              <>
                같은 결제를 다시 요청하지 않고
                <br />
                기존 결과만 확인하고 있습니다.
              </>
            }
            tone="loading"
          />
        );
      case 'fulfillment_pending':
        return (
          <Status
            title="승차권을 준비하고 있어요"
            description={
              <>
                모의 결제가 완료됐어요.
                <br />
                이제 모의 발권을 마무리합니다.
              </>
            }
            tone="loading"
          />
        );
      case 'payment_failed':
        return (
          <Status
            title="모의 결제가 완료되지 않았어요"
            description={
              <>
                선택한 여정은 그대로 보관했어요.
                <br />
                내용을 확인하거나 다시 체험할 수 있습니다.
              </>
            }
            tone="warning"
          >
            <BackButton onClick={() => go('review')}>선택 내용 확인</BackButton>
          </Status>
        );
      case 'payment_unknown':
        return (
          <Status
            title="결제 결과 확인이 필요해요"
            description={
              <>
                모의 결제 응답이 도착하지 않았어요.
                <br />
                다시 결제하기 전에 결과를 확인해 주세요.
              </>
            }
            tone="warning"
          >
            <p className="status-note">새 결제 요청 없이 기존 모의 결과를 확인합니다.</p>
          </Status>
        );
      case 'print_error':
        return (
          <Status
            title="모의 결제는 완료됐어요"
            description={
              <>
                모의 발권은 아직 끝나지 않았어요.
                <br />
                결제 없이 발권 상태만 다시 확인해 주세요.
              </>
            }
            tone="warning"
          >
            <p className="status-note">
              실제 기기에서는 발권기 상태와 운영 안내에 따라
              <br />
              재출력 또는 직원의 도움을 받아야 합니다.
            </p>
          </Status>
        );
      case 'complete':
        return (
          <Status
            title="모의 발권 완료"
            description={<>{selected?.name}까지 즐거운 여행 되세요!</>}
            tone="success"
          >
            <div className="success-detail">
              <strong>수원 → {selected?.name}</strong>
              {dateLabel(session.date)} · 일반 {session.passengers}명<br />
              {train?.name} · {train?.depart} 출발
            </div>
            <p className="status-note">체험용 결과이며 실제 승차권으로 사용할 수 없습니다.</p>
          </Status>
        );
    }
  }
  return (
    <>
      <Head>
        <title>한눈에 고르는 승차권 | 다음역, 수원</title>
        <meta name="description" content="수원역에서 출발하는 승차권을 골라 모의 발권까지 체험해 보세요." />
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#005bac" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#101a25" media="(prefers-color-scheme: dark)" />
        <link rel="icon" href="/assets/brand/koraillogo.svg" type="image/svg+xml" />
        <link
          rel="stylesheet"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard-gov-dynamic-subset.min.css"
        />
        <link rel="stylesheet" href="/assets/kiosk.css?v=20261217-night-train" />
      </Head>
      <a className="skip-link" href="#screen-title">
        주요 내용으로 이동
      </a>
      <div className="kiosk-shell">
        <header className="kiosk-header">
          <div className="station-brand">
            <img src="/assets/brand/koraillogo.svg" width="149" height="36" alt="KORAIL" />
            <span className="brand-divider" aria-hidden="true" />
            <div className="station-name">
              <strong>수원역</strong>
              <span>Suwon Station</span>
            </div>
          </div>
          <div className="header-tools">
            <button
              id="large-type"
              className="tool-button"
              type="button"
              aria-pressed={large}
              onClick={() => {
                setLarge(!large);
                setAnnouncement(large ? '기본 글자 크기로 돌아왔습니다.' : '큰 글자를 켰습니다.');
              }}
            >
              <span className="type-icon" aria-hidden="true">
                가
              </span>
              <span>큰 글자</span>
            </button>
            <button
              id="help-button"
              className="tool-button"
              type="button"
              onClick={() =>
                showDialog(
                  '승차권 체험 이용 안내',
                  <>
                    <ol>
                      <li>도착역, 가는 날, 인원을 선택해 주세요.</li>
                      <li>예시 열차를 고른 뒤 선택 내용을 확인하세요.</li>
                      <li>모의 결제와 발권을 체험할 수 있어요.</li>
                    </ol>
                    <p>
                      큰 글자 버튼으로 글자 크기를 바꿀 수 있습니다. 이 체험에는 자동 종료 시간이 없어
                      천천히 이용할 수 있어요.
                    </p>
                    <p>실제 열차 조회, 요금 결제, 종이 승차권 출력은 이루어지지 않습니다.</p>
                  </>,
                )
              }
            >
              <span className="help-icon" aria-hidden="true">
                ?
              </span>
              <span>이용 안내</span>
            </button>
          </div>
        </header>
        <nav className="progress-nav" aria-label="승차권 구매 단계">
          <ol id="progress-list">
            {['여정 선택', '열차 선택', '내용 확인', '발권 완료'].map((label, i) => (
              <li
                key={label}
                aria-current={i === step ? 'step' : undefined}
                className={i < step ? 'done' : undefined}
              >
                <span>{i < step ? '✓' : i + 1}</span>
                {label}
              </li>
            ))}
          </ol>
          <span className="demo-label">모의 체험</span>
        </nav>
        <main id="kiosk-main" className="workspace">
          <section id="screen" ref={screen} className="screen" aria-labelledby="screen-title">
            <div key={session.stage} className={moving ? 'screen-view entering' : 'screen-view'}>
              {content()}
            </div>
          </section>
          <aside className="journey-summary" aria-labelledby="summary-title">
            <div className="pass">
              <div className="summary-top">
                <h2 id="summary-title">예시 승차권</h2>
                <svg className="rail-icon" aria-hidden="true" viewBox="0 0 40 40" fill="none">
                  <rect
                    x="10"
                    y="4"
                    width="20"
                    height="27"
                    rx="6"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M11 17h18M16 4v13m8-13v13M13 31l-4 5m18-5 4 5M15 35h10"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <circle cx="15" cy="25" r="2" fill="currentColor" />
                  <circle cx="25" cy="25" r="2" fill="currentColor" />
                </svg>
              </div>
              <div className="summary-route">
                <div>
                  <span>출발</span>
                  <strong>수원</strong>
                </div>
                <span className="route-line" aria-hidden="true" />
                <div>
                  <span>도착</span>
                  <strong id="summary-destination" key={selected?.id} className={selected ? '' : 'unset'}>
                    {selected?.name || '선택 전'}
                  </strong>
                </div>
              </div>
              <RailWindow key={session.destination + step} run={moving} />
            </div>
            <dl className="summary-details">
              <div>
                <dt>가는 날</dt>
                <dd id="summary-date">{dateLabel(session.date)}</dd>
              </div>
              <div>
                <dt>인원</dt>
                <dd id="summary-passengers">일반 {session.passengers}명</dd>
              </div>
              <div id="summary-train-row" hidden={!train}>
                <dt>열차</dt>
                <dd id="summary-train">{train ? train.name + ' · ' + train.depart : ''}</dd>
              </div>
            </dl>
            <div className="summary-bottom">
              <div className="summary-fare">
                <span>총 예시 운임</span>
                <strong id="summary-fare" key={train?.id} className={train ? '' : 'is-unset'}>
                  {train ? money(model.totalFare(session)) : '열차 선택 후'}
                </strong>
              </div>
              <p id="action-hint" className="action-hint">
                {action.hint}
              </p>
              <button
                id="primary-action"
                className="primary-action"
                type="button"
                disabled={action.disabled}
                onClick={primary}
              >
                {action.text}
                <Arrow />
              </button>
            </div>
          </aside>
        </main>
        <footer className="kiosk-footer">
          <button
            id="reset-button"
            className="reset-button"
            type="button"
            disabled={pending(session)}
            onClick={() => {
              if (!current.current.destination && current.current.stage === 'configure') reset();
              else
                showDialog(
                  '처음으로 돌아갈까요?',
                  <p>
                    선택한 여정과 모의 체험 내용을 지우고 새로 시작합니다. 실제 거래에는 영향이 없습니다.
                  </p>,
                  reset,
                );
            }}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <path
                d="M3 10.5 12 3l9 7.5M6 9v11h12V9m-9 11v-7h6v7"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            처음으로
          </button>
          <p>시간표와 운임은 예시이며 실제 결제되지 않습니다.</p>
          {onlinePage ? (
            <a className="project-return" href="/#projects">
              작품 목록으로 ↗
            </a>
          ) : (
            <span className="footer-mark">다음역, 수원</span>
          )}
        </footer>
      </div>
      <div
        id="announcement"
        className="visually-hidden"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement}
      </div>
      <dialog
        ref={dialog}
        id="info-dialog"
        aria-labelledby="dialog-title"
        onClose={() => {
          setDialogInfo(null);
          if (dialogOrigin.current?.isConnected) dialogOrigin.current.focus({ preventScroll: true });
          dialogOrigin.current = null;
        }}
      >
        <div className="dialog-inner">
          <div className="dialog-heading">
            <h2 id="dialog-title">{dialogInfo?.title || '이용 안내'}</h2>
            <button
              id="dialog-close"
              className="dialog-close"
              type="button"
              aria-label="닫기"
              onClick={closeDialog}
            >
              ×
            </button>
          </div>
          <div id="dialog-body">{dialogInfo?.body}</div>
          <div id="dialog-actions" className="dialog-actions">
            {dialogInfo?.confirm && (
              <button type="button" onClick={closeDialog}>
                계속 이용하기
              </button>
            )}
            <button
              className="confirm"
              type="button"
              onClick={() => {
                const confirm = dialogInfo?.confirm;
                if (confirm) dialogOrigin.current = null;
                closeDialog();
                confirm?.();
              }}
            >
              {dialogInfo?.confirm ? '처음으로 돌아가기' : '확인했어요'}
            </button>
          </div>
        </div>
      </dialog>
      <noscript>
        <div className="noscript-notice">
          승차권 체험을 이용하려면 브라우저에서 JavaScript를 켜 주세요. <a href="/">시안 목록으로 돌아가기</a>
        </div>
      </noscript>
    </>
  );
}
