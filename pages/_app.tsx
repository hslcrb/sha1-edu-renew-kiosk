import type { AppProps } from 'next/app';
import '@fontsource/nanum-myeongjo/700.css';
import '../src/launcher/emblem.css';

export default function Exhibition({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}
