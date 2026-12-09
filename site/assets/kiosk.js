(function () {
  'use strict';
  const model = window.KioskModel;
  const screen = document.querySelector('#screen');
  const primary = document.querySelector('#primary-action');
  const resetButton = document.querySelector('#reset-button');
  const dialog = document.querySelector('#info-dialog');
  const announcement = document.querySelector('#announcement');
  const queryScenario = new URLSearchParams(window.location.search).get('scenario');
  const scenario = ['empty', 'payment-failed', 'payment-unknown', 'print-error'].includes(queryScenario) ? queryScenario : '';
  const timers = new Set();
  let session = model.createSession(model.koreaClock().date);
  let dialogOrigin = null;
  let generation = 0;
  const money = value => value.toLocaleString('ko-KR') + '원';
  const safe = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  const destination = () => model.destinations.find(item => item.id === session.destination);
  const pending = () => ['payment_pending', 'fulfillment_pending', 'result_pending'].includes(session.stage);
  const arrow = '<svg class="journey-arrow" aria-hidden="true" viewBox="0 0 60 24" fill="none"><path d="M2 12h54m-8-8 8 8-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const back = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M19 12H5m6-6-6 6 6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const info = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.7"/><path d="M12 10v7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="7" r="1" fill="currentColor"/></svg>';
  const check = '<svg aria-hidden="true" viewBox="0 0 48 48" fill="none"><path d="m11 24 9 9 18-19" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const warning = '<svg aria-hidden="true" viewBox="0 0 48 48" fill="none"><path d="M24 12v16" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><circle cx="24" cy="36" r="2.2" fill="currentColor"/></svg>';

  function dateLabel(value, long = false) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '날짜 선택';
    const date = new Date(value + 'T12:00:00Z');
    if (Number.isNaN(date.valueOf())) return '날짜 선택';
    const day = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', weekday: 'short' }).format(date);
    const month = Number(value.slice(5, 7));
    const number = Number(value.slice(8, 10));
    return long ? `${value.slice(0, 4)}년 ${month}월 ${number}일 (${day})` : `${month}월 ${number}일 (${day})`;
  }
  function announce(message) { announcement.textContent = message; }
  function later(callback, delay) {
    const current = generation;
    const timer = window.setTimeout(() => {
      timers.delete(timer);
      if (current === generation) callback();
    }, delay);
    timers.add(timer);
  }
  function heading(title, description) {
    return `<header class="screen-header"><h1 id="screen-title" tabindex="-1">${title}</h1><p class="screen-intro">${description}</p></header>`;
  }
  function backButton(action, text) {
    return `<button class="back-button" type="button" data-action="${action}">${back}${text}</button>`;
  }
  function choiceStrip() {
    return `<p class="selection-strip"><strong>수원 → ${safe(destination().name)}</strong><span class="strip-divider" aria-hidden="true"></span><span>${dateLabel(session.date)}</span><span>일반 ${session.passengers}명</span></p>`;
  }
  function configureMarkup() {
    const clock = model.koreaClock();
    const selected = destination();
    return heading('어디로 떠나세요?', '도착역과 일정을 선택해 주세요.') +
      `<div class="route-choice"><div class="route-place"><span>출발역</span><strong>수원</strong></div>${arrow}<div class="route-place destination"><span>도착역</span><strong class="${selected ? '' : 'unset'}">${selected ? safe(selected.name) : '선택해 주세요'}</strong></div></div>` +
      `<fieldset class="destination-fieldset"><legend>도착역 선택</legend><div class="station-grid">${model.destinations.map(station => `<button type="button" class="station-button" data-station="${station.id}" aria-label="${station.name}" aria-pressed="${session.destination === station.id}"><strong>${station.name}</strong><small>${station.english}</small></button>`).join('')}</div></fieldset>` +
      `<div class="trip-options"><div><label class="field-label" for="travel-date">가는 날</label><input id="travel-date" class="date-input" type="date" min="${clock.date}" max="${model.addDays(clock.date, 30)}" value="${safe(session.date)}" required aria-describedby="date-note"><span id="date-note" class="field-note">오늘부터 30일 뒤까지 선택할 수 있어요.</span></div><div><span id="passenger-label" class="field-label">인원</span><div class="counter" role="group" aria-labelledby="passenger-label"><button class="counter-button" type="button" data-count="-1" aria-label="인원 줄이기" ${session.passengers === 1 ? 'disabled' : ''}>−</button><output id="passengers-value" tabindex="-1" aria-live="polite">${session.passengers}<span>명</span></output><button class="counter-button" type="button" data-count="1" aria-label="인원 늘리기" ${session.passengers === 6 ? 'disabled' : ''}>+</button></div><span class="field-note">일반 승차권, 최대 6명</span></div></div>`;
  }
  function optionsMarkup() {
    return heading('어떤 열차를 타실까요?', '원하는 출발 시간을 골라 주세요.') + choiceStrip() +
      `<div class="train-list" role="group" aria-label="예시 열차 선택">${session.trains.map(train => `<button type="button" class="train-option" data-train="${train.id}" aria-pressed="${session.train?.id === train.id}" aria-label="${train.name}, ${train.depart} 출발, ${train.arrive} 도착${train.nextDay ? ' 다음 날' : ''}, 1명 ${money(train.fare)}"><div><div class="train-name"><span>${train.name}</span><span class="train-tag">시간표 예시</span></div><div class="train-times"><strong>${train.depart}</strong><span class="time-connector">${Math.floor(train.duration / 60)}시간 ${train.duration % 60}분</span><span class="arrival-label"><strong>${train.arrive}</strong>${train.nextDay ? '<small>다음 날</small>' : ''}</span></div></div><div class="train-price"><strong>${money(train.fare)}</strong><span>${session.train?.id === train.id ? '✓ 선택됨' : '1명 기준'}</span></div></button>`).join('')}</div>` +
      backButton('configure', '여정 다시 선택');
  }
  function reviewMarkup() {
    const train = session.train;
    return heading('선택한 내용을 확인해 주세요', '날짜, 인원, 운임을 한 번 더 살펴보세요.') +
      `<div class="review-ticket"><div class="ticket-route"><div><small>출발역</small><strong>수원</strong></div>${arrow}<div><small>도착역</small><strong>${safe(destination().name)}</strong></div></div><dl class="ticket-details"><div><dt>가는 날</dt><dd>${dateLabel(session.date)}</dd></div><div><dt>인원</dt><dd>일반 ${session.passengers}명</dd></div><div><dt>예시 열차</dt><dd>${train.name}</dd></div><div><dt>출발 / 도착</dt><dd>${train.depart} / ${train.arrive}${train.nextDay ? ' (다음 날)' : ''}</dd></div></dl><div class="ticket-total"><span>총 예시 운임</span><strong>${money(model.totalFare(session))}</strong></div></div>` +
      `<p class="review-note">${info}<span>카드 정보 없이 구매 과정을 체험합니다.<br>실제 결제와 승차권 발권은 이루어지지 않습니다.</span></p>` +
      backButton('options', '다른 열차 선택');
  }
  function statusMarkup(title, description, symbol, additional = '', tone = '') {
    return `<div class="status-screen">${symbol === 'loading' ? '<div class="processing-ring" aria-hidden="true"></div>' : `<div class="status-symbol ${tone}" aria-hidden="true">${symbol}</div>`}<h1 id="screen-title" tabindex="-1">${title}</h1><p class="screen-intro">${description}</p>${additional}</div>`;
  }
  function screenMarkup() {
    switch (session.stage) {
      case 'configure': return configureMarkup();
      case 'options': return optionsMarkup();
      case 'review': return reviewMarkup();
      case 'empty': return statusMarkup('선택할 수 있는 열차가 없어요', '다른 날짜나 도착역을 선택해 주세요.', warning, '<p class="status-note">이 화면은 예시 시간표를 사용합니다.<br>실제 열차의 운행 여부를 뜻하지 않습니다.</p>', 'warning');
      case 'payment_pending': return statusMarkup('모의 결제 중이에요', '잠시만 기다려 주세요.<br>실제 요금은 청구되지 않습니다.', 'loading');
      case 'result_pending': return statusMarkup('모의 결제 결과를 확인해요', '같은 결제를 다시 요청하지 않고<br>기존 결과만 확인하고 있습니다.', 'loading');
      case 'fulfillment_pending': return statusMarkup('승차권을 준비하고 있어요', '모의 결제가 완료됐어요.<br>이제 모의 발권을 마무리합니다.', 'loading');
      case 'payment_failed': return statusMarkup('모의 결제가 완료되지 않았어요', '선택한 여정은 그대로 보관했어요.<br>내용을 확인하거나 다시 체험할 수 있습니다.', warning, backButton('review', '선택 내용 확인'), 'warning');
      case 'payment_unknown': return statusMarkup('결제 결과 확인이 필요해요', '모의 결제 응답이 도착하지 않았어요.<br>다시 결제하기 전에 결과를 확인해 주세요.', warning, '<p class="status-note">새 결제 요청 없이 기존 모의 결과를 확인합니다.</p>', 'warning');
      case 'print_error': return statusMarkup('모의 결제는 완료됐어요', '모의 발권은 아직 끝나지 않았어요.<br>결제 없이 발권 상태만 다시 확인해 주세요.', warning, '<p class="status-note">실제 기기에서는 발권기 상태와 운영 안내에 따라<br>재출력 또는 직원의 도움을 받아야 합니다.</p>', 'warning');
      case 'complete': return statusMarkup('모의 발권 완료', '여행 준비를 모두 마쳤어요.<br>새로운 여정도 체험해 보세요.', check, `<div class="success-detail"><strong>수원 → ${safe(destination().name)}</strong>${dateLabel(session.date)} · 일반 ${session.passengers}명<br>${session.train.name} · ${session.train.depart} 출발</div><p class="status-note">체험용 결과이며 실제 승차권으로 사용할 수 없습니다.</p>`, 'success');
      default: return configureMarkup();
    }
  }
  function primaryConfiguration() {
    const valid = Boolean(destination()) && model.validDate(session.date, model.koreaClock().date);
    switch (session.stage) {
      case 'configure': return { text: '열차 조회', disabled: !valid, hint: !destination() ? '도착역을 선택해 주세요.' : !valid ? '선택할 수 있는 날짜를 확인해 주세요.' : '선택한 일정의 예시 열차를 확인해요.' };
      case 'options': return { text: '선택 내용 확인', disabled: !session.train, hint: session.train ? '선택한 열차와 운임을 확인해요.' : '원하는 열차를 선택해 주세요.' };
      case 'review': return { text: '모의 결제·발권', disabled: false, hint: '실제 결제 없이 발권을 체험해요.' };
      case 'empty': return { text: '여정 다시 선택', disabled: false, hint: '날짜나 도착역을 바꿔 보세요.' };
      case 'payment_failed': return { text: '다시 모의 결제', disabled: false, hint: '실제 결제는 발생하지 않아요.' };
      case 'payment_unknown': return { text: '결과 확인하기', disabled: false, hint: '새로운 결제를 요청하지 않아요.' };
      case 'print_error': return { text: '발권 다시 확인', disabled: false, hint: '결제는 다시 진행하지 않아요.' };
      case 'complete': return { text: '새로 시작하기', disabled: false, hint: '선택한 내용을 지우고 처음으로 돌아가요.' };
      default: return { text: '처리 중', disabled: true, hint: '잠시만 기다려 주세요.' };
    }
  }
  function render(focusTitle = true) {
    document.body.dataset.stage = session.stage;
    document.body.dataset.paymentAttempts = String(session.paymentAttempts);
    screen.innerHTML = screenMarkup();
    const selected = destination();
    const destinationElement = document.querySelector('#summary-destination');
    destinationElement.textContent = selected?.name || '선택 전';
    destinationElement.classList.toggle('unset', !selected);
    document.querySelector('#summary-date').textContent = dateLabel(session.date);
    document.querySelector('#summary-passengers').textContent = `일반 ${session.passengers}명`;
    document.querySelector('#summary-train-row').hidden = !session.train;
    document.querySelector('#summary-train').textContent = session.train ? `${session.train.name} · ${session.train.depart}` : '';
    const fare = document.querySelector('#summary-fare');
    fare.textContent = session.train ? money(model.totalFare(session)) : '열차 선택 후';
    fare.classList.toggle('is-unset', !session.train);
    const action = primaryConfiguration();
    primary.innerHTML = `${action.text}<span aria-hidden="true">›</span>`;
    primary.disabled = action.disabled;
    document.querySelector('#action-hint').textContent = action.hint;
    resetButton.disabled = pending();
    const index = session.stage === 'configure' ? 0 : ['options', 'empty'].includes(session.stage) ? 1 : session.stage === 'complete' ? 3 : 2;
    document.querySelectorAll('#progress-list li').forEach((item, number) => {
      item.classList.toggle('done', number < index);
      if (number === index) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    if (focusTitle) {
      screen.querySelector('#screen-title').focus({ preventScroll: true });
      if (window.matchMedia('(max-width: 850px)').matches) screen.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  }
  function go(stage) {
    session.stage = stage;
    render();
    announce(screen.querySelector('#screen-title').textContent);
  }
  function reset() {
    generation += 1;
    timers.forEach(timer => window.clearTimeout(timer));
    timers.clear();
    session = model.createSession(model.koreaClock().date);
    document.body.classList.remove('large-type');
    document.querySelector('#large-type').setAttribute('aria-pressed', 'false');
    render();
    announce('새로운 여정을 시작합니다. 이전 선택을 모두 지웠습니다.');
  }
  function checkSelection(requireFutureTrain = false) {
    const clock = model.koreaClock();
    if (!destination() || !model.validDate(session.date, clock.date)) {
      session = model.updateSelection(session, { date: clock.date });
      go('configure');
      showDialog('일정을 다시 확인해 주세요', '<p>한국 날짜가 바뀌었거나 선택한 날짜가 유효하지 않습니다. 여행 날짜를 다시 선택해 주세요.</p>');
      return false;
    }
    if (requireFutureTrain && !model.hasFutureDeparture(session.train, session.date, clock)) {
      session.train = null;
      session.trains = model.buildTrains(session.destination, session.date, clock);
      go(session.trains.length ? 'options' : 'empty');
      showDialog('열차를 다시 선택해 주세요', '<p>선택한 열차의 출발 시간이 지났습니다. 현재 시각으로 예시 시간표를 다시 조회했어요. 다른 열차를 선택해 주세요.</p>');
      return false;
    }
    return true;
  }
  function loadTrains() {
    if (!checkSelection()) return;
    session.trains = model.buildTrains(session.destination, session.date, model.koreaClock());
    session.train = null;
    if (scenario === 'empty' && !session.scenarioUsed) {
      session.scenarioUsed = true;
      session.trains = [];
    }
    go(session.trains.length ? 'options' : 'empty');
  }
  function finishFulfillment() {
    go('fulfillment_pending');
    later(() => {
      if (scenario === 'print-error' && !session.scenarioUsed) {
        session.scenarioUsed = true;
        go('print_error');
      } else go('complete');
    }, 850);
  }
  function pay() {
    if (!['review', 'payment_failed'].includes(session.stage) || !session.train || !checkSelection(true)) return;
    session.paymentAttempts += 1;
    go('payment_pending');
    later(() => {
      if (scenario === 'payment-failed' && !session.scenarioUsed) {
        session.scenarioUsed = true;
        go('payment_failed');
      } else if (scenario === 'payment-unknown' && !session.scenarioUsed) {
        session.scenarioUsed = true;
        go('payment_unknown');
      } else finishFulfillment();
    }, 850);
  }
  function showDialog(title, markup, confirmAction = null) {
    dialogOrigin = document.activeElement;
    document.querySelector('#dialog-title').textContent = title;
    document.querySelector('#dialog-body').innerHTML = markup;
    const actions = document.querySelector('#dialog-actions');
    actions.replaceChildren();
    if (confirmAction) {
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.textContent = '계속 이용하기';
      cancel.addEventListener('click', () => dialog.close());
      actions.append(cancel);
    }
    const confirm = document.createElement('button');
    confirm.type = 'button';
    confirm.className = 'confirm';
    confirm.textContent = confirmAction ? '처음으로 돌아가기' : '확인했어요';
    confirm.addEventListener('click', () => {
      if (confirmAction) dialogOrigin = null;
      dialog.close();
      if (confirmAction) confirmAction();
    });
    actions.append(confirm);
    dialog.showModal();
  }

  primary.addEventListener('click', () => {
    if (primary.disabled || pending()) return;
    switch (session.stage) {
      case 'configure': loadTrains(); break;
      case 'options': if (session.train && checkSelection(true)) go('review'); break;
      case 'review': case 'payment_failed': pay(); break;
      case 'empty': go('configure'); break;
      case 'payment_unknown':
        go('result_pending');
        later(finishFulfillment, 850);
        break;
      case 'print_error': finishFulfillment(); break;
      case 'complete': reset(); break;
    }
  });
  screen.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled || pending()) return;
    if (button.dataset.station && session.stage === 'configure') {
      session = model.updateSelection(session, { destination: button.dataset.station });
      render(false);
      screen.querySelector(`[data-station="${session.destination}"]`).focus({ preventScroll: true });
      announce(`${destination().name} 도착역을 선택했습니다.`);
    } else if (button.dataset.count && session.stage === 'configure') {
      const change = Number(button.dataset.count);
      session = model.updateSelection(session, { passengers: session.passengers + change });
      render(false);
      const current = screen.querySelector(`[data-count="${change}"]`);
      (current.disabled ? screen.querySelector('#passengers-value') : current).focus({ preventScroll: true });
      announce(`인원 ${session.passengers}명`);
    } else if (button.dataset.train && session.stage === 'options') {
      session.train = session.trains.find(train => train.id === button.dataset.train) || null;
      render(false);
      screen.querySelector(`[data-train="${session.train.id}"]`).focus({ preventScroll: true });
      announce(`${session.train.name}, ${session.train.depart} 출발을 선택했습니다.`);
    } else if (button.dataset.action) {
      go(button.dataset.action);
    }
  });
  screen.addEventListener('change', event => {
    if (event.target.id === 'travel-date') {
      session = model.updateSelection(session, { date: event.target.value });
      render(false);
      screen.querySelector('#travel-date').focus({ preventScroll: true });
      announce(model.validDate(session.date, model.koreaClock().date) ? `${dateLabel(session.date, true)} 선택` : '오늘부터 30일 뒤까지의 날짜를 선택해 주세요.');
    }
  });
  document.querySelector('#large-type').addEventListener('click', event => {
    const enabled = document.body.classList.toggle('large-type');
    event.currentTarget.setAttribute('aria-pressed', String(enabled));
    announce(enabled ? '큰 글자를 켰습니다.' : '기본 글자 크기로 돌아왔습니다.');
  });
  document.querySelector('#help-button').addEventListener('click', () => {
    showDialog('승차권 체험 이용 안내', '<ol><li>도착역, 가는 날, 인원을 선택해 주세요.</li><li>예시 열차를 고른 뒤 선택 내용을 확인하세요.</li><li>모의 결제와 발권을 체험할 수 있어요.</li></ol><p>큰 글자 버튼으로 글자 크기를 바꿀 수 있습니다. 이 체험에는 자동 종료 시간이 없어 천천히 이용할 수 있어요.</p><p>실제 열차 조회, 요금 결제, 종이 승차권 출력은 이루어지지 않습니다.</p>');
  });
  resetButton.addEventListener('click', () => {
    if (pending()) return;
    if (!session.destination && session.stage === 'configure') reset();
    else showDialog('처음으로 돌아갈까요?', '<p>선택한 여정과 모의 체험 내용을 지우고 새로 시작합니다. 실제 거래에는 영향이 없습니다.</p>', reset);
  });
  document.querySelector('#dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (dialogOrigin?.isConnected && !dialogOrigin.disabled) dialogOrigin.focus({ preventScroll: true });
    dialogOrigin = null;
  });
  render(false);
})();
