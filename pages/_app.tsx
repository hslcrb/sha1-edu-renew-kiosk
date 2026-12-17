import type { AppProps } from 'next/app';
import '@fontsource/nanum-myeongjo/700.css';

export default function Exhibition({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}
