import Head from 'next/head';
import dynamic from 'next/dynamic';

const Experience = dynamic(() => import('../../src/harugyeol/experience'), {
  ssr: false,
  loading: () => <p role="status" style={{padding: 24}}>하루결 불러오는 중…</p>
});

export default function Stage3() {
  return <>
    <Head>
      <title>하루결 | v2 편의 개선</title>
      <meta name="color-scheme" content="light dark"/>
      <meta name="theme-color" content="#0a6348"/>
      <link rel="stylesheet" href="/assets/harugyeol-experience.css?v=20261217"/>
    </Head>
    <Experience version={2}/>
  </>;
}
