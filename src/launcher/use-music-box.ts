import {useCallback, useEffect, useRef, useState} from 'react';

// Original 6/8 miniature in D. Each bar starts with three arpeggio pitches,
// then six melody slots. Zero lets the preceding tine ring.
const score = [
  [50,57,66, 78, 0,81, 83, 0,81],
  [49,57,64, 76, 0, 0, 73, 0,76],
  [47,54,62, 74, 0,78, 81, 0,78],
  [45,52,61, 76, 0, 0,  0, 0,73],
  [43,50,59, 71, 0,74, 79, 0,81],
  [42,50,57, 78, 0, 0, 74, 0,69],
  [40,47,55, 71, 0,74, 76, 0,79],
  [45,52,61, 76, 0, 0,  0, 0,81],
  [50,57,66, 86, 0,81, 83, 0,78],
  [49,57,64, 85, 0,81, 76, 0, 0],
  [47,54,62, 83, 0,78, 74, 0,76],
  [42,49,57, 78, 0, 0,  0, 0,81],
  [43,50,59, 79, 0,78, 76, 0,74],
  [45,52,61, 73, 0,76, 81, 0, 0],
  [50,57,66, 74, 0, 0,  0, 0, 0],
  [45,52,61,  0, 0,69, 73, 0,76],
];

// Mix one seamless loop on demand. Camera rendering and main-thread timers
// have no effect on note timing. Ringing tails wrap into the opening bar.
function makeLoop(ctx: AudioContext) {
  const rate = 24000, step = rate / 3;
  const loop = ctx.createBuffer(1, score.length * step * 6, rate);
  const samples = loop.getChannelData(0);
  const tine = Float32Array.from({length: rate * 3}, (_, i) => {
    const t = i / rate, p = 2 * Math.PI * 440 * t;
    return Math.min(1, t * 170) * Math.exp(-2.65 * t) *
      (Math.sin(p) + .19 * Math.sin(p * 2.003) + .12 * Math.sin(p * 4.08) * Math.exp(-12 * t));
  });
  function ring(start: number, pitch: number, volume: number) {
    const ratio = 2 ** ((pitch - 69) / 12);
    for (let i = 0; i * ratio < tine.length - 1; i++) {
      const x = i * ratio, a = Math.floor(x);
      samples[(start + i) % samples.length] += volume * (tine[a] + (x - a) * (tine[a+1] - tine[a]));
    }
  }
  score.forEach(([bass, fifth, third, ...melody], bar) => {
    const start = bar * step * 6;
    [bass, fifth, third, fifth].forEach((note, i) =>
      ring(start + [0, 1, 2, 4][i] * step, note + 12, i ? .032 : .052));
    melody.forEach((note, i) => {
      if (note) ring(start + i * step + 430, note, i % 3 ? .072 : .1);
    });
  });
  return loop;
}

function prepare(ctx: AudioContext) {
  const source = ctx.createBufferSource();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  source.buffer = makeLoop(ctx);
  source.loop = true;
  source.connect(master);
  const hall = ctx.createConvolver();
  const impulse = ctx.createBuffer(2, Math.round(ctx.sampleRate * 1.65), ctx.sampleRate);
  for (let i = 0; i < 2; i++) {
    const data = impulse.getChannelData(i);
    for (let j = Math.floor(ctx.sampleRate * .03); j < data.length; j++)
      data[j] = (Math.random() * 2 - 1) * (1 - j / data.length) ** 4;
  }
  hall.buffer = impulse;
  const wet = ctx.createGain();
  wet.gain.value = .22;
  source.connect(hall).connect(wet).connect(master);
  source.start();
  return master.gain;
}

export function useMusicBox() {
  const [playing, setPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const onToggle = useRef(() => {});
  const toggle = useCallback(() => onToggle.current(), []);

  useEffect(() => {
    if (!window.AudioContext) { setUnavailable(true); return; }
    let ctx: AudioContext | null = null, gain: AudioParam;
    let enabled = false, timer = 0;
    function dispose() {
      window.clearTimeout(timer);
      onToggle.current = () => {};
      void ctx?.close().catch(() => {});
      ctx = null;
    }
    function fail() {
      if (!ctx && !enabled) return;
      enabled = false;
      dispose();
      setPlaying(false);
      setUnavailable(true);
    }
    function sync() {
      if (!ctx) return;
      window.clearTimeout(timer);
      const audible = enabled && !document.hidden;
      gain.setTargetAtTime(audible ? 1 : 0, ctx.currentTime, audible ? .12 : .05);
      if (audible) void ctx.resume().catch(fail);
      else if (document.hidden) void ctx.suspend().catch(fail);
      else timer = window.setTimeout(() => { void ctx?.suspend().catch(fail); }, 300);
    }
    onToggle.current = () => {
      enabled = !enabled;
      try {
        if (!ctx) { ctx = new AudioContext(); gain = prepare(ctx); }
        sync();
        setPlaying(enabled);
      } catch { fail(); }
    };
    document.addEventListener('visibilitychange', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      enabled = false;
      dispose();
    };
  }, []);

  return {playing, toggle, unavailable};
}
