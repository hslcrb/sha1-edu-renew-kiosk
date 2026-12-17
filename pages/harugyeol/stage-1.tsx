import Head from 'next/head';
import dynamic from 'next/dynamic';
const HarugyeolApp = dynamic(()=>import('../../src/harugyeol/app'),{ssr:false,loading:()=> <p style={{padding:24}}>하루결 불러오는 중…</p>});
export default function Stage1(){return <><Head><title>하루결 | 1단계 초기안</title><meta name="color-scheme" content="light dark"/><meta name="theme-color" content="#05ad43"/><link rel="stylesheet" href="/assets/harugyeol-stage.css?v=20261217-meadow"/></Head><HarugyeolApp stage={1} otherHref="/harugyeol/stage-2"/></>}
