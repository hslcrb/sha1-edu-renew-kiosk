import Head from 'next/head';
import { Meadow } from '../../src/harugyeol/app';

export default function HarugyeolLanding(){
  return <>
    <Head>
      <title>하루결 | 한봄 바이브 코딩 앱 제작</title>
      <meta name="color-scheme" content="light dark"/>
      <meta name="theme-color" content="#0a6348"/>
      <link rel="canonical" href="https://edu.kioskrenew.rhee.life/harugyeol/"/>
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.8/dist/web/variable/pretendardvariable-gov-dynamic-subset.css"/>
      <link rel="stylesheet" href="/assets/harugyeol-landing.css?v=20261217-meadow"/>
    </Head>
    <main>
      <header><a className="back" href="/#projects">← 한봄 디지털 발표회</a><span>응용프로그래밍개발</span></header>
      <section className="cover">
        <Meadow/>
        <div className="title">
          <p>가볍게 기록하는 오늘</p>
          <h1>하루결</h1>
        </div>
      </section>
      <nav className="stages" aria-label="하루결 시안">
        <a className="stage" href="/harugyeol/stage-1">
          <span><small>1단계 · 초기안</small><strong>직접 입력하기</strong>
            <span>식단과 운동, 체중을 직접 적어 보세요.</span></span>
          <b aria-hidden="true">↗</b>
        </a>
        <a className="stage" href="/harugyeol/stage-2">
          <span><small>2단계 · 개선안</small><strong>빠르게 기록하기</strong>
            <span>한 번에 기록하고 일주일의 변화를 살펴보세요.</span></span>
          <b aria-hidden="true">↗</b>
        </a>
      </nav>
      <p className="foot">기록은 이 브라우저에 단계별로 따로 저장돼요.</p>
    </main>
  </>;
}
