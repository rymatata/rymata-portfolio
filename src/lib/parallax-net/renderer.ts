import { MAX_PIXEL_RATIO, createNetPainter, type NetPainter } from "./gpu";
import { follow, hide, lead, motion, requestFrame } from "./motion";
import { CAMERA, NET, buildScene, pointOnOriginPlane, seededRandom, viewProjection, type CameraConfig, type NetConfig, type NetScene, type NetVariant, type WorldPoint } from "./scene";

// Decided once per page load and shared by every variant, so matching cells and spacing lay out the same dots
let layout: { seed: number; compact: boolean } | null = null;

// A pull of every dot toward one spot on the page, as a net leaving for About converges into its headshot (the net morph)
// Read on every frame, so whatever drives it can run it forward, hold it, or play it back, and the dots follow
export interface NetGather {
    /* 0 leaves each dot where the motion puts it, 1 puts every dot on the spot; null once the gather is over, handing the dots back to the motion */
    amount(): number | null;

    /* The spot, in px from the window's top-left; null until there's one to aim at, holding the dots where the motion puts them */
    anchor(): { x: number; y: number } | null;
}

export interface NetRenderer {
    /* Fits the canvas and takes over the shared motion; under reduced motion, draws one still frame instead */
    play(): void;

    /* Hands the motion back but keeps drawing it until release(), so a fade-out matches the net fading in */
    pause(): void;

    /* Pulls every dot toward the gather's anchor until its amount turns null or release(); asks for every frame meanwhile, so it moves even with no net leading */
    gather(source: NetGather): void;

    /* While paused, stops drawing and shrinks the canvas to 1 px, handing its GPU memory back until the next play(); drops any gather */
    release(): void;

    /* Frees every GPU resource */
    destroy(): void;
}

// null without WebGL2 or with only software rendering, leaving the plain gradient
export function createNetRenderer(canvas: HTMLCanvasElement, variant: NetVariant): NetRenderer | null {
    const net = NET[variant];
    layout ??= { seed: Math.floor(Math.random() * 2 ** 32), compact: window.innerWidth < 600 };
    const scene = buildScene(net, layout.compact, seededRandom(layout.seed));
    const painter = createNetPainter(canvas, { count: scene.dots.length, pairs: scene.pairs, maxDistance: net.maxDistance, dotRadius: net.dotRadius });

    return painter && netRenderer(canvas, painter, scene, net, CAMERA[variant]);
}

function netRenderer(canvas: HTMLCanvasElement, painter: NetPainter, scene: NetScene, net: NetConfig, camera: CameraConfig): NetRenderer {
    // xyzw per dot, uploaded every frame; y is each dot's height, which only a gather moves
    const positions = new Float32Array(scene.dots.length * 4);
    const matrix = new Float32Array(16);
    const light = new Float32Array(3);
    const spot: WorldPoint = { x: 0, y: 0, z: 0 };  // The gather's anchor in world units
    const resizeObserver = new ResizeObserver(resize);

    let playing = false;
    let destroyed = false;
    let pixelRatio = 1;
    let gathering: NetGather | null = null;

    function play() {
        if (playing || destroyed) return;
        playing = true;
        lead(draw, net, camera);  // First, so the very first net has a camera in place before it draws
        resize();
        resizeObserver.observe(canvas);
    }

    function pause() {
        if (!playing) return;
        playing = false;
        follow(draw);
    }

    function gather(source: NetGather) {
        if (destroyed) return;
        gathering = source;
        requestFrame();  // With no net leading, the motion may have stopped looping
    }

    function release() {
        if (playing || destroyed) return;
        gathering = null;
        hide(draw);
        resizeObserver.disconnect();
        canvas.width = canvas.height = 1;
    }

    function destroy() {
        pause();
        release();
        destroyed = true;
        canvas.removeEventListener("webglcontextrestored", requestFrame);
        painter.destroy();
    }

    function resize() {
        pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
        const width = Math.round((canvas.clientWidth || 1) * pixelRatio);
        const height = Math.round((canvas.clientHeight || 1) * pixelRatio);
        if (canvas.width === width && canvas.height === height) return;
        canvas.width = width;
        canvas.height = height;

        // Resizing wipes the canvas; repaint now so the frame about to show isn't blank
        draw();
    }

    // Paints the shared motion, pulled by any gather; false while the shaders are still linking or a gather runs, true once painted or if it never can
    function draw(): boolean {
        const { width, height } = canvas;
        viewProjection(camera, motion.view, matrix, light, width / height);
        const pull = gatherAmount(width / height);

        // Vanta's spin around the Y axis, from the shared turn instead of frame count, then the gather's share of the way to its anchor
        scene.dots.forEach((dot, i) => {
            const angle = dot.angle + dot.spin * motion.turn;
            const x = dot.radius * Math.cos(angle);
            const z = dot.radius * Math.sin(angle);
            positions[i * 4] = x + (spot.x - x) * pull;
            positions[i * 4 + 1] = dot.height + (spot.y - dot.height) * pull;
            positions[i * 4 + 2] = z + (spot.z - z) * pull;
        });

        // A gather asks for every frame until it ends, so it moves even with no net leading the motion
        const painted = painter.paint(positions, matrix, light, height / 2 / Math.tan(motion.view.fov / 2), (net.lineWidth / 2) * pixelRatio);
        return painted && !gathering;
    }

    // This frame's share of the way from each dot to the gather's anchor, with spot moved onto the anchor; 0 with no gather to follow, or nothing yet to aim at
    //* The anchor lands on the plane through the origin that faces the camera, so the dots meet at the net's middle depth, drawn the size its middle dots are
    //* Lines between dots that meet shrink to nothing, so the painter needs no change to draw a gathered net
    function gatherAmount(aspect: number): number {
        if (!gathering) return 0;
        const amount = gathering.amount();
        if (amount === null) {
            gathering = null;
            return 0;
        }

        const anchor = gathering.anchor();
        if (!anchor) return 0;

        // The window spot as clip coordinates across the canvas, y up
        const box = canvas.getBoundingClientRect();
        const x = ((anchor.x - box.left) / (box.width || 1)) * 2 - 1;
        const y = 1 - ((anchor.y - box.top) / (box.height || 1)) * 2;
        pointOnOriginPlane(motion.view, aspect, x, y, spot);
        return amount;
    }

    // Paints every net again once the painter has rebuilt a lost context
    canvas.addEventListener("webglcontextrestored", requestFrame);

    return { play, pause, gather, release, destroy };
}
