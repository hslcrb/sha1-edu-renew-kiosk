import Head from 'next/head';
import { Meadow } from '../../src/harugyeol/app';

export default function HarugyeolLanding(){
  return <>
    <Head>
      <title>하루결 | 한봄 바이브 코딩 앱 제작</title>
      <meta name="description" content="응용프로그래밍개발 수업에서 만든 식단·운동·체중 기록 앱. 예시 기록으로 체험하거나 버전별로 비교해 보세요."/>
      <meta name="color-scheme" content="light dark"/>
      <meta name="theme-color" content="#0a6348"/>
      <link rel="canonical" href="/harugyeol/"/>
      <style>{'@font-face{font-family:"Pretendard GOV Variable";src:url("/assets/fonts/PretendardGOVVariable-1.3.8.woff2") format("woff2");font-weight:45 920;font-display:swap}'}</style>
      <link rel="stylesheet" href="/assets/harugyeol-landing.css?v=20261217-versions"/>
    </Head>
    <main className="edition">
      <header>
        <a className="back" href="/#projects">← 한봄 디지털 발표회</a>
        <a className="demo" href="/harugyeol/stage-4?demo=1">예시 기록으로 체험하기 <span aria-hidden="true">↗</span></a>
      </header>
      <section className="cover">
        <Meadow/>
        <div className="title">
          <p>가볍게 기록하는 오늘</p>
          <h1>하루결</h1>
        </div>
      </section>
      <nav className="stages" aria-label="하루결 시작하기">
        <a className="stage featured" href="/harugyeol/stage-4">
          <span><small>v3 · 완성본</small><strong>오늘 기록하기</strong>
            <span>식단과 운동, 체중을 적고 일주일의 변화를 살펴보세요.</span></span>
          <b aria-hidden="true">↗</b>
        </a>
        <a className="stage alternate" href="/harugyeol/stage-3">
          <span><small>v2 · 편의 개선</small><strong>빠르게 입력하기</strong>
            <span>최근 기록이나 추천 항목을 고르고 내용을 확인해 보세요.</span></span>
          <b aria-hidden="true">↗</b>
        </a>
      </nav>
      <nav className="archive" aria-label="하루결 이전 버전">
        <a href="/harugyeol/stage-2">v1 · 디자인 개선 <span aria-hidden="true">↗</span></a>
        <a href="/harugyeol/stage-1">v0 · 초기안 <span aria-hidden="true">↗</span></a>
      </nav>
      <p className="foot">기록은 이 브라우저에 버전별로 저장돼요. 예시 기록은 저장되지 않아요.</p>
    </main>
  </>;
}
