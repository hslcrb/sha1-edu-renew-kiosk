import Head from 'next/head';
import Clinic from '../../src/clinic/app';

export default function FirstReservation() {
    return (
        <>
            <Head>
                <title>바로봄 | 병원 진료 예약 초기안</title>
                <link rel="icon" href="/assets/brand/barobom.svg" type="image/svg+xml" />
                <link rel="stylesheet" href="/assets/clinic.css?v=20261230-2" />
            </Head>
            <Clinic version={0} />
        </>
    );
}
