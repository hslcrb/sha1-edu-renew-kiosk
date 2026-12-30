import { PerspectiveCamera, MathUtils } from 'three';


// Seconds, east, elevation, field axis, yaw (turning left), tilt, roll, vertical FOV.
// All positions are in metres in the original Y-up school coordinate frame.
const track = [
    [0,   42.2, 11.9, 30.0, 19.8, 22.5, -1.2, 52],
    [1.8, 38.2, 14.7, 21.0, 18.0, 22.3, -0.7, 48],
    [3.1, 34.2, 18.2, 13.6, 12.6, 18.8,  0.0, 47],
    [4.2, 30.8, 22.1,  7.3, 18.4,  9.2,  1.6, 50],
    [5.6, 25.0, 24.4,  1.7, 56.0, -3.2,  2.4, 56],
    [7.0, 20.0, 24.6, -1.2,109.0, -6.1,  1.1, 60],
    [8.8, 17.6, 23.8, -2.8,150.0,  3.5, -0.5, 57],
    [11,  16.5, 23.2, -3.5,164.0, 10.2, -0.3, 54],
    [14,  15.7, 22.9, -3.6,171.0, 10.5,  0.0, 52],
    [16,  15.4, 22.8, -3.5,173.0,  9.8,  0.0, 53],
    [19,  15.2, 22.8, -3.4,174.0,  8.9,  0.0, 54],
];
const secant = (i: number, k: number) =>
    (track[i+1][k] - track[i][k]) / (track[i+1][0] - track[i][0]);

// The tangent flattens at a local peak so the shot cannot dip through a parapet.
function tangent(i: number, k: number) {
    if (!i) return secant(0, k);
    if (i === track.length - 1) return 0;
    const a = secant(i-1, k), b = secant(i, k);
    return a*b > 0 ? 2*a*b/(a+b) : 0;
}

export function rooftopPose(camera: PerspectiveCamera, seconds: number) {
    const t = MathUtils.clamp(seconds, 0, 19);
    let i = 0;
    while (i < track.length-2 && track[i+1][0] < t) i++;
    const dt = track[i+1][0] - track[i][0];
    const u = (t-track[i][0]) / dt, v = 1-u;
    const key = (k: number) => track[i][k]*v*v*(1+2*u) + track[i+1][k]*u*u*(1+2*v)
        + dt*u*v*(v*tangent(i,k) - u*tangent(i+1,k));
    const drift = Math.max(0, seconds-19);
    const portrait = MathUtils.smoothstep(1.3-camera.aspect, 0, .8);
    const approach = portrait * (1 - MathUtils.smoothstep(t, 3.2, 6));
    // Pull back along the sight line on phones to keep the complete name in frame.
    const yaw = MathUtils.degToRad(key(4)+1.75*Math.sin(drift*.16));
    // Pulling back crosses the east wing (ridge at 13.27 m). Rise gently
    // above the roof on narrow screens and rejoin the climb before the turn.
    const clearance = portrait * (1 - MathUtils.smoothstep(t, 0, 3.55));
    camera.position.set(key(1)+Math.sin(yaw)*approach*6 + .55*Math.sin(drift*.21),
        key(2)-approach*1.7 + 4.15*clearance + .09*Math.sin(drift*.23),
        key(3)+Math.cos(yaw)*approach*6);
    camera.rotation.set(MathUtils.degToRad(key(5)-2.8*clearance+.52*Math.sin(drift*.27)),yaw,
        MathUtils.degToRad(key(6)),'YXZ');
    camera.fov = key(7)+portrait*20;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
}
