// The two four-second Adieu film loops are used together as in
// hslcrb/adieu2026/components/Hero.tsx @ 9bae8d97. Both tracks are video-only.
// The flight paths and three-dimensional shells come from Blender's new-year.py.
import * as THREE from 'three';
import show from '../../site/assets/winter/new-year.json';

type Options = {
    center?: THREE.Vector3;
    width?: number;
    height?: number;
    yaw?: number;
    mobile?: boolean;
};

const sparkVertex = `
attribute vec4 radiance;
attribute float diameter;
uniform float projectionScale;
varying vec4 tint;
void main() {
    vec4 p = modelViewMatrix * vec4(position,1.);
    gl_Position = projectionMatrix * p;
    gl_PointSize = clamp(diameter * projectionScale / max(1., -p.z), 1.35, 256.);
    tint = radiance;
}`;

// The fourth component selects a hot ember, diffuse light in the mist,
// or a small diffraction cross at the tip of a shell.
const sparkFragment = `
varying vec4 tint;
void main() {
    vec2 p = abs(gl_PointCoord * 2. - 1.);
    float r2 = dot(p,p);
    float v = exp(-5.5*r2);
    if (tint.a > .5) v = exp(-6.8*r2);
    if (tint.a > 1.5) {
        float axis = min(p.x,p.y) * 29.;
        v = exp(-57.*r2) + .62*exp(-axis-2.6*r2);
    }
    gl_FragColor = vec4(tint.rgb * v * (1. - smoothstep(.60,1.,r2)), 1.);
}`;

function film(source: string) {
    const video = document.createElement('video');
    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    video.loop = true;
    video.preload = 'auto';
    video.src = source;
    const texture = new THREE.VideoTexture(video);
    const material = new THREE.ShaderMaterial({
        uniforms: { film: { value: texture } },
        vertexShader: `
            varying vec2 coords;
            void main(){
                coords = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
            }`,
        fragmentShader: `
            uniform sampler2D film;
            varying vec2 coords;
            void main(){
                vec3 light = max(vec3(0.), texture2D(film, coords).rgb - .035);
                vec2 edge = min(coords, 1.-coords);
                gl_FragColor = vec4(light * 1.64 * smoothstep(0.,.09,min(edge.x,edge.y)),1.);
            }`,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
    });
    let running = false;
    return {
        material,
        update(time: number, playing: boolean) {
            // Keep the particle clock independent of autoplay/decoder support.
            if (playing !== running) {
                running = playing;
                if (playing) void video.play().catch(() => {});
                else video.pause();
            }
            if (video.readyState >= 2 && !video.error) {
                const target = time % 4;
                const drift = Math.abs(video.currentTime - target);
                if (!video.seeking && Math.min(drift, 4 - drift) > (playing ? .34 : .045)) {
                    video.currentTime = target;
                }
                material.visible = true;
            } else material.visible = false;
        },
        dispose() {
            video.pause();
            texture.dispose();
            material.dispose();
            video.removeAttribute('src');
            video.load();
        },
    };
}

function emberBuffer() {
    // The ports share the same two shader programs. Allocate once per port,
    // send only the live range, and do no per-particle object allocation.
    const capacity = 32768;
    const positions = new THREE.BufferAttribute(new Float32Array(capacity * 3), 3);
    const radiance = new THREE.BufferAttribute(new Float32Array(capacity * 4), 4);
    const diameter = new THREE.BufferAttribute(new Float32Array(capacity), 1);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', positions);
    geometry.setAttribute('radiance', radiance);
    geometry.setAttribute('diameter', diameter);
    const attributes = [positions, radiance, diameter];
    for (const attr of attributes) attr.setUsage(THREE.DynamicDrawUsage);
    const material = new THREE.ShaderMaterial({
        uniforms: { projectionScale: { value: 640 } },
        vertexShader: sparkVertex,
        fragmentShader: sparkFragment,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
    });
    const particles = new THREE.Points(geometry, material);
    particles.frustumCulled = false;
    particles.renderOrder = 4;
    const size = new THREE.Vector2();
    particles.onBeforeRender = (renderer, _scene, camera) => {
        material.uniforms.projectionScale.value =
            renderer.getDrawingBufferSize(size).height * camera.projectionMatrix.elements[5] * .5;
    };
    let count = 0;
    return {
        particles,
        add(x: number, y: number, z: number, width: number, color: number[], energy: number, type = 0) {
            if (count >= capacity) return;
            positions.setXYZ(count, x, y, z);
            radiance.setXYZW(count, energy * color[0], energy * color[1], energy * color[2], type);
            diameter.setX(count, width);
            count++;
        },
        submit() {
            geometry.setDrawRange(0, count);
            for (const attr of attributes) {
                attr.clearUpdateRanges();
                if (count) attr.addUpdateRange(0, count * attr.itemSize);
                attr.needsUpdate = true;
            }
            count = 0;
        },
        dispose() {
            geometry.dispose();
            material.dispose();
        },
    };
}

const gold = [1, .62, .24];
const white = [1, .91, .72];

// The original Blender coordinates are Z-up. Convert to Three's Y-up frame
// with the horizon on -Z. The launch point and burst use the same transform.
function barrage(pool: ReturnType<typeof emberBuffer>, seconds: number, width: number, height: number, small: boolean) {
    const { add } = pool;
    const xScale = width / 88;
    const yScale = height / 26;
    const radius = Math.min(width / 65, height / 32);
    const pixel = Math.max(.56, Math.min(1.2, width / 170));
    let flash = 0;
    for (const shell of show.shots) {
        const age = (seconds - shell.start + show.seconds) % show.seconds;
        const { frames, path, style } = shell;
        const color = show.colors[shell.color];
        const [ox, oy, oz] = frames[0];
        const X = ox * xScale;
        const Y = (oz - 19) * yScale;
        const Z = (17 - oy) * yScale;
        const launch = (age + 1.23) % show.seconds;
        if (launch < 1.85) {
            for (let i = 0; i < 104; i++) {
                const lag = i / 104;
                const t = (launch - lag * .62) / 1.23;
                if (t < 0 || t > 1) continue;
                const frame = (path.length - 1) * t;
                const idx = Math.floor(frame);
                const a = path[idx], b = path[idx + 1] || a, k = frame - idx;
                const x = (a[0] + (b[0] - a[0]) * k) * xScale + lag * Math.sin(i * 71);
                const y = (a[2] + (b[2] - a[2]) * k - 19) * yScale - lag * lag;
                const z = (17 - a[1] - (b[1] - a[1]) * k) * yScale;
                add(x, y, z, (i ? .5 : 1.5) * pixel, gold, (1 - lag) * 1.24);
                if (!i) {
                    add(x, y, z, 5 * pixel, gold, .64, 1);
                    add(x, y, z, 9 * pixel, white, 1.2, 2);
                }
            }
        }
        if (age * show.fps >= frames.length - 1) continue;
        const life = age * show.fps / (frames.length - 1);
        const fade = Math.min(1, (1 - life) * 2.15);
        const ignition = Math.exp(-age * 6);
        flash = Math.max(flash, ignition * .75 + fade * .25);
        add(X, Y, Z, 47 * radius, color, .26 * fade, 1);
        add(X, Y, Z, 17 * radius, color, ignition * .85 + .14 * fade, 1);
        add(X, Y, Z, 13 * radius, white, ignition * 1.6, 2);
        const willow = style === 'willow';
        const tips: number[][] = show.vectors[style];
        const samples = small ? 9 : willow ? 22 : 15;
        for (let j = 0; j < samples; j++) {
            const trail = j / samples;
            const frame = (age - trail * (willow ? .99 : .47)) * show.fps;
            if (frame < 0) break;
            const idx = Math.floor(frame);
            const a = frames[idx], b = frames[idx + 1] || a, k = frame - idx;
            const cx = X + (a[0] + (b[0] - a[0]) * k - ox) * radius;
            const cy = Y + (a[2] + (b[2] - a[2]) * k - oz) * radius;
            const r = (a[3] + (b[3] - a[3]) * k) * radius;
            for (let i = 0; i < tips.length; i++) {
                const v = tips[i];
                const x = cx + v[0] * r;
                const y = cy + v[2] * r;
                const z = Z - v[1] * r;
                const tint = i >= tips.length - 42 ? gold : color;
                const flicker = .68 + .32 * Math.sin(i * 87.2 + age * 14 + j * .6);
                const light = fade * flicker * (1 - trail);
                add(x, y, z, (j ? .53 : .8) * pixel, tint, light * (j ? .75 : 2.4));
                if (!j) {
                    add(x, y, z, 3.9 * pixel, tint, light * .55, 1);
                    if (i % 19 === 0) add(x, y, z, 7.5 * pixel, white, light * 1.13, 2);
                }
            }
        }
    }
    pool.submit();
    return flash;
}

export function createRooftopFireworks(scene: THREE.Scene, options: Options = {}) {
    const width = options.width ?? 200;
    const height = options.height ?? 85;
    const loops = [film('/assets/winter/adieu-fireworks.mp4'), film('/assets/winter/adieu-sparks.mp4')];
    const plane = new THREE.PlaneGeometry(1, 1);
    function sector(center: THREE.Vector3, yaw: number, offset: number, scale: number) {
        const group = new THREE.Group();
        group.name = 'Adieu rooftop';
        group.position.copy(center);
        group.rotation.y = yaw;
        group.scale.setScalar(scale);
        const pool = emberBuffer();
        group.add(pool.particles);
        const panels = loops.map(({material}) => {
            const mesh = new THREE.Mesh(plane, material);
            mesh.renderOrder = 3;
            mesh.rotation.x = .2;
            group.add(mesh);
            return mesh;
        });
        scene.add(group);
        return { group, pool, panels, offset, center };
    }
    const sectors = [
        sector(new THREE.Vector3(-23, 105, -120), 0, .12, .92),
        sector(new THREE.Vector3(-112, 45, -19), Math.PI / 2, 8.4, .9),
        sector(options.center ?? new THREE.Vector3(-35, 109, 235), options.yaw ?? Math.PI, 3.8, 1.64),
    ];
    const forward = new THREE.Vector3(), toward = new THREE.Vector3();
    return {
        update(time: number, playing = true, camera?: THREE.PerspectiveCamera) {
            loops[0].update(time, playing);
            loops[1].update(time + .9, playing);
            if (camera) camera.getWorldDirection(forward);
            const aspect = camera?.aspect ?? (options.mobile ? .55 : 1.65);
            const small = options.mobile ?? aspect < .95;
            const span = width * THREE.MathUtils.clamp(aspect / 1.47 * (small ? 1.33 : 1), .47, 1);
            let flash = 0;
            for (const {group, pool, panels, offset, center} of sectors) {
                const facing = camera ? forward.dot(toward.subVectors(center, camera.position).normalize()) : 1;
                group.visible = facing > .12;
                if (!group.visible) continue;
                group.position.y = center.y + (small ? 11 : 0);
                const scale = Math.min(span * .285, height * .72);
                panels[0].position.set(-.19 * span, -.2 * height, -6);
                panels[1].position.set(.21 * span, -.25 * height, 3);
                panels[0].scale.setScalar(scale);
                panels[1].scale.setScalar(scale * 1.32);
                const light = barrage(pool, time + offset, span, height, small);
                flash = Math.max(flash, light * Math.min(1, facing * 1.65));
            }
            return flash;
        },
        dispose() {
            for (const {group, pool} of sectors) {
                scene.remove(group);
                pool.dispose();
            }
            for (const loop of loops) loop.dispose();
            plane.dispose();
        },
    };
}
