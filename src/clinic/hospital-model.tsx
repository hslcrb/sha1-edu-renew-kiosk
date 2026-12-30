import { useEffect, useRef } from 'react';

type Props = { className: string; src?: string; still?: boolean };

export function HospitalModel({ className, src = '/assets/brand/clinic.glb', still = false }: Props) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const controller = new AbortController();
        const { signal } = controller;
        let running = false;
        let model: Awaited<ReturnType<typeof import('./hospital-scene').mountHospital>>;

        // The exhibition card sits below the fold. Do not compete for the GPU
        // or network while the opening shot is playing.
        const observer = new IntersectionObserver(async ([entry]) => {
            running = entry.isIntersecting;
            if (model) return model.visible(running);
            if (!running || canvas.dataset.model === 'loading') return;
            canvas.dataset.model = 'loading';
            try {
                const { mountHospital } = await import('./hospital-scene');
                if (signal.aborted) return;
                model = await mountHospital(canvas, src, still, signal);
                if (!signal.aborted) model.visible(running);
            } catch (error) {
                if (signal.aborted) return;
                canvas.dataset.model = 'failed';
                console.warn('Hospital model unavailable', error);
            }
        });
        observer.observe(canvas);
        return () => {
            controller.abort();
            observer.disconnect();
            delete canvas.dataset.model;
        };
    }, [src, still]);

    return (
        <canvas
            className={className}
            ref={ref}
            role="img"
            aria-label="구급차와 가로수가 있는 한봄병원 3D 모형"
            width={600}
            height={500}
        />
    );
}
