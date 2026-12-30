// Offline render of the same Three.js scene used on the kiosk.
// Requires system Chromium with H.264 support, ffmpeg and the npm dependencies.
// Run from the project root: node scripts/render-rooftop.mjs
// --proof samples six angles without changing any published assets.
// To refresh only the clean background plate, add --roof-only.
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

const proof = process.argv.includes('--proof');
const roofOnly = process.argv.includes('--roof-only');
const fps = 12, width = 960, height = 540;
const out = 'site/assets/winter';
const work = '.tmp/hanbom-frames';
mkdirSync(work, { recursive: true });

const compiled = (await build({
    stdin: {
        resolveDir: process.cwd(),
        contents: `
        import { mountRooftop } from './src/launcher/rooftop-scene';
        import { INTRO_SECONDS } from './src/launcher/rooftop-config';
        import { VideoTexture, Scene } from 'three';
        const canvas = document.querySelector('canvas');
        const videos = [];
        // The two Adieu loops live off-DOM. Record their elements while the
        // scene is being constructed so that seeking finishes before draw().
        const element = document.createElement.bind(document);
        document.createElement = (...args) => {
            const node = element(...args);
            if (args[0] === 'video') videos.push(node);
            return node;
        };
        // A paused video has no continuous requestVideoFrameCallback. Force a
        // fresh upload even if the last frame callback was delivered late.
        VideoTexture.prototype.update = function () { this.needsUpdate = true };
        function waitFor(video, name) {
            return new Promise((resolve, reject) => {
                const abort = new AbortController(), signal = abort.signal;
                const clear = () => { abort.abort(); clearTimeout(timer) };
                const failed = () => { clear(); reject(new Error(video.src + ' failed at ' + name)) };
                const timer = setTimeout(failed, 15000);
                video.addEventListener('error', failed, { signal });
                video.addEventListener(name, () => { clear(); resolve() }, { signal });
            });
        }
        let scene;
        window.setup = async ([w, h]) => {
            scene = await mountRooftop(canvas, new AbortController().signal);
            document.createElement = element;
            scene.size(w, h);
            if (videos.length !== 2) throw Error('Expected both Adieu films');
            for (const v of videos) {
                if (v.error) throw Error('H.264 unavailable: ' + v.src);
                if (v.readyState < 2) await waitFor(v, 'loadeddata');
                if (!v.videoWidth || Math.abs(v.duration-4) > .01) throw Error('Invalid film: ' + v.src);
            }
            return { seconds: INTRO_SECONDS, films: videos.map(v => v.src) };
        };
        window.frame = async ([t, poster, clean]) => {
            await Promise.all(videos.map(async video => {
                const phase = video.src.endsWith('adieu-sparks.mp4') ? .9 : 0;
                const target = (t + phase) % video.duration;
                if (Math.abs(video.currentTime - target) < 1e-5) return;
                const done = waitFor(video, 'seeked');
                video.currentTime = target;
                await done;
            }));
            // simpleShow draws its own animated shells over the roof still.
            // Mask only those three sectors after update() and before the
            // renderer traverses the scene. The next update resets visibility.
            if (clean) {
                const previous = Scene.prototype.onBeforeRender;
                let masked = 0;
                Scene.prototype.onBeforeRender = function () {
                    for (const group of this.children) {
                        if (group.name !== 'Adieu rooftop') continue;
                        group.visible = false;
                        masked++;
                    }
                };
                try { scene.draw(t, false) }
                finally { Scene.prototype.onBeforeRender = previous }
                if (masked !== 3) throw Error('Unexpected fireworks sector count');
            } else {
                scene.draw(t, false);
            }
            if (canvas.getContext('webgl2').isContextLost()) throw Error('Lost WebGL context');
            return (poster ? canvas.toDataURL('image/jpeg', .92)
                           : canvas.toDataURL('image/png')).split(',')[1];
        };`,
    },
    write: false, bundle: true, format: 'iife', minify: true,
})).outputFiles[0].contents;

const files = new Map(['hanbom.glb', 'suwon-terrain.bin', 'suwon-buildings.bin', 'suwon-landmarks.glb',
    'suwon-trees.bin', 'suwon-streets.glb', 'suwon-extras.glb', 'adieu-fireworks.mp4', 'adieu-sparks.mp4']
    .map(file => ['/assets/winter/' + file, readFileSync(out + '/' + file)]));
const server = createServer((req, res) => {
    if (req.url === '/') {
        res.setHeader('content-type', 'text/html');
        return res.end('<link rel="icon" href="data:,"><canvas></canvas><script src="/main.js"></script>');
    }
    if (req.url === '/main.js') {
        res.setHeader('content-type', 'text/javascript');
        return res.end(compiled);
    }
    const file = files.get(req.url.split('?')[0]);
    if (!file) { res.writeHead(404); return res.end(); }
    const match = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    const start = match ? Number(match[1]) : 0;
    const end = match?.[2] ? Number(match[2]) : file.length - 1;
    res.setHeader('content-type', req.url.endsWith('.mp4') ? 'video/mp4' : 'model/gltf-binary');
    res.setHeader('accept-ranges', 'bytes');
    if (match) {
        res.statusCode = 206;
        res.setHeader('content-range', 'bytes ' + start + '-' + end + '/' + file.length);
    }
    res.end(file.subarray(start, end + 1));
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser, frameCount;
try {
    browser = await chromium.launch({
        executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
        args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
    });
    const page = await browser.newPage();
    page.on('pageerror', console.error);
    page.on('console', msg => { if (msg.type() === 'error') console.error(msg.text()); });
    await page.goto('http://127.0.0.1:' + server.address().port);
    const { seconds, films } = await page.evaluate(options => window.setup(options), [width, height]);
    console.log({ seconds, films, fps, width, height });
    const capture = async (t, path, poster = false, clean = false) => {
        const data = await page.evaluate(options => window.frame(options), [t, poster, clean]);
        writeFileSync(path + '.tmp', Buffer.from(data, 'base64'));
        renameSync(path + '.tmp', path);
    };
    if (proof) {
        for (const t of [7.3, 8.8, 12, 2.5, 5.6, 18]) await capture(t, work+'/test-'+t+'.png',false,t===18);
    } else if (!roofOnly) await capture(0, out + '/hanbom-first.jpg', true);
    if (!proof) await capture(18, out + '/hanbom-roof.jpg', true, true);
    frameCount = proof || roofOnly ? 0 : fps * seconds;
    const start = Date.now();
    for (let i = 0; i < frameCount; i++) {
        const path = work + '/' + String(i).padStart(4, '0') + '.png';
        if (process.argv.includes('--resume') && existsSync(path)) continue;
        await capture(i / fps, path);
        if (i < 3 || (i + 1) % fps === 0)
            console.log(i + 1, '/', frameCount, ((Date.now() - start) / 1000).toFixed(2), 's');
    }
} finally {
    await browser?.close();
    server.close();
}

if (roofOnly || proof) process.exit(0);
execFileSync('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(fps),
    '-i', work + '/%04d.png', '-frames:v', String(frameCount), '-an', '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p', '-vf', 'scale=out_color_matrix=bt709:out_range=tv',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-preset', 'fast', '-crf', '22', '-movflags', '+faststart', work + '/intro.mp4',
], { stdio: 'inherit' });
renameSync(work + '/intro.mp4', out + '/hanbom-intro.mp4');
