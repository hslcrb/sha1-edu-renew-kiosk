import {
    BufferGeometry,
    Color,
    Matrix4,
    Mesh,
    MeshBasicMaterial,
    OrthographicCamera,
    Scene,
    Vector3,
    WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// The offline submission forbids network connections, including fetch(data:).
async function loadBinary(src: string, signal: AbortSignal) {
    const prefix = 'data:model/gltf-binary;base64,';
    if (src.startsWith(prefix)) {
        return Uint8Array.from(atob(src.slice(prefix.length)), (c) => c.charCodeAt(0)).buffer;
    }
    for (let attempt = 0; ; attempt++) {
        try {
            const response = await fetch(src, { signal, cache: attempt ? 'reload' : 'default' });
            if (!response.ok) throw new Error('Hospital GLB HTTP ' + response.status);
            return await response.arrayBuffer();
        } catch (error) {
            if (signal.aborted || attempt) throw error;
        }
    }
}

// Orthographic fallback for machines without WebGL2. Project the same indexed
// Blender vertices through Three's camera and depth-test each triangle.
function softwareRenderer(canvas: HTMLCanvasElement, geometry: BufferGeometry) {
    const ctx = canvas.getContext('2d');
    const positions = geometry.getAttribute('position');
    const colors = geometry.getAttribute('color');
    const rgb = new Float32Array(positions.count * 3);
    const points = new Float32Array(positions.count * 3);
    const indices = geometry.index.array;
    const color = new Color();
    for (let i = 0; i < positions.count; i++) {
        color
            .fromBufferAttribute(colors, i)
            .convertLinearToSRGB()
            .multiplyScalar(255)
            .toArray(rgb, i * 3);
    }
    let image: ImageData;
    let depth: Float32Array;
    const point = new Vector3();
    const matrix = new Matrix4();
    return (camera: OrthographicCamera) => {
        const { width, height } = canvas;
        if (!image || image.width !== width || image.height !== height) {
            image = ctx.createImageData(width, height);
            depth = new Float32Array(width * height);
        }
        image.data.fill(0);
        depth.fill(Infinity);
        camera.updateMatrixWorld();
        matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        for (let i = 0; i < positions.count; i++) {
            point.fromBufferAttribute(positions, i).applyMatrix4(matrix);
            points[3 * i] = ((point.x + 1) * width) / 2;
            points[3 * i + 1] = ((1 - point.y) * height) / 2;
            points[3 * i + 2] = point.z;
        }
        for (let j = 0; j < indices.length; j += 3) {
            const a = indices[j] * 3,
                b = indices[j + 1] * 3,
                c = indices[j + 2] * 3;
            const ax = points[a],
                ay = points[a + 1];
            const bx = points[b],
                by = points[b + 1];
            const cx = points[c],
                cy = points[c + 1];
            const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
            if (area >= -1e-6) continue;
            const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
            const x1 = Math.min(width, Math.ceil(Math.max(ax, bx, cx)));
            const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)));
            const y1 = Math.min(height, Math.ceil(Math.max(ay, by, cy)));
            for (let y = y0; y < y1; y++) {
                for (let x = x0; x < x1; x++) {
                    const dx = x + 0.5 - ax,
                        dy = y + 0.5 - ay;
                    const u = (dx * (cy - ay) - dy * (cx - ax)) / area;
                    const v = (dy * (bx - ax) - dx * (by - ay)) / area;
                    const w = 1 - u - v;
                    if (u < 0 || v < 0 || w < 0) continue;
                    const z = points[a + 2] * w + points[b + 2] * u + points[c + 2] * v;
                    const pixel = y * width + x;
                    if (depth[pixel] <= z) continue;
                    depth[pixel] = z;
                    for (let k = 0; k < 3; k++) {
                        image.data[pixel * 4 + k] = rgb[a + k] * w + rgb[b + k] * u + rgb[c + k] * v;
                    }
                    image.data[pixel * 4 + 3] = 255;
                }
            }
        }
        ctx.putImageData(image, 0, 0);
    };
}

export async function mountHospital(
    canvas: HTMLCanvasElement,
    src: string,
    still: boolean,
    signal: AbortSignal,
) {
    const gltf = await new GLTFLoader().parseAsync(await loadBinary(src, signal), '');
    signal.throwIfAborted();
    const hospital = gltf.scene.getObjectByName('Barobom') as Mesh<BufferGeometry, MeshBasicMaterial>;
    const mesh = hospital.geometry;
    if (!mesh.index || !mesh.hasAttribute('color')) throw new Error('Expected a vertex-lit hospital mesh');
    // The area light and ambient occlusion are baked in Blender. No cubemap,
    // shadow maps or extra draw calls need to be shipped to the browser.
    hospital.material.dispose();
    hospital.material = new MeshBasicMaterial({ vertexColors: true });
    const scene = new Scene();
    scene.add(hospital);
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 64);
    const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
    const renderer = context ? new WebGLRenderer({ canvas, context, alpha: true }) : null;
    const fallback = renderer ? null : softwareRenderer(canvas, mesh);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let active = false,
        raf = 0,
        last = 0,
        clock = 0;
    let x = 0,
        y = 0,
        targetX = 0,
        targetY = 0;

    function start() {
        if (active && !document.hidden && !raf) raf = requestAnimationFrame(frame);
    }
    function frame(now: number) {
        raf = 0;
        if (!active || document.hidden) return;
        const animated = !still && !motion.matches;
        const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.04;
        if (dt < (renderer ? 0.033 : 0.08) && last) return start();
        last = now;
        if (animated) clock += dt;
        const ease = 1 - Math.exp(-7 * dt);
        x = animated ? x + (targetX - x) * ease : 0;
        y = animated ? y + (targetY - y) * ease : 0;
        const idle = animated && renderer ? 0.055 * Math.sin(clock * 0.58) : 0;
        const angle = Math.atan2(8, 15) + 0.26 * x + idle;
        camera.position.set(17 * Math.sin(angle), 10.1 - y * 2, 17 * Math.cos(angle));
        camera.lookAt(0, 1.69, 0);
        if (renderer) renderer.render(scene, camera);
        else fallback(camera);
        if (canvas.dataset.model === 'loading') canvas.dataset.model = renderer ? 'webgl' : 'software';
        if (animated && (renderer || Math.hypot(x - targetX, y - targetY) > 0.005)) start();
    }
    function resize() {
        const width = canvas.clientWidth,
            height = canvas.clientHeight;
        if (!width || !height) return;
        // The software path supersamples edges in lieu of WebGL MSAA.
        const scale = renderer
            ? Math.min(2, devicePixelRatio || 1, 1400 / Math.max(width, height))
            : Math.min(2, 1050 / Math.max(width, height));
        const w = Math.round(width * scale),
            h = Math.round(height * scale);
        if (renderer) renderer.setSize(w, h, false);
        else {
            canvas.width = w;
            canvas.height = h;
        }
        const unit = Math.max(11.55 / width, 9.625 / height) / 2;
        camera.left = -(camera.right = width * unit);
        camera.bottom = -(camera.top = height * unit);
        camera.updateProjectionMatrix();
        last = 0;
        start();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    canvas.addEventListener(
        'pointermove',
        (e) => {
            if (still || motion.matches) return;
            const rect = canvas.getBoundingClientRect();
            targetX = (2 * (e.clientX - rect.left)) / rect.width - 1;
            targetY = (2 * (e.clientY - rect.top)) / rect.height - 1;
            start();
        },
        { signal },
    );
    canvas.addEventListener(
        'pointerleave',
        () => {
            targetX = targetY = 0;
            start();
        },
        { signal },
    );
    document.addEventListener('visibilitychange', start, { signal });
    canvas.addEventListener('webglcontextrestored', resize, { signal });
    motion.addEventListener('change', start, { signal });
    signal.addEventListener(
        'abort',
        () => {
            active = false;
            cancelAnimationFrame(raf);
            observer.disconnect();
            mesh.dispose();
            hospital.material.dispose();
            renderer?.dispose();
        },
        { once: true },
    );
    return {
        visible(on: boolean) {
            active = on;
            if (on) resize();
        },
    };
}
