let applePath, colaPath, mcdPath, nikePath, amazonGroup;
let googleLetters = [];
let googleGoogol = null;
let googleOne = null;
let googleTail = [];
const googleColors = ["#4285F4", "#EA4335", "#FBBC05", "#34A853"];
const googleTailPalette = [[251, 188, 5], [52, 168, 83], [66, 133, 244], [234, 67, 53], [251, 188, 5]];

function googleTailColor(t) {
    const scaled = (((t % 1) + 1) % 1) * 4;
    const index = Math.min(3, Math.floor(scaled));
    const f = scaled - index;
    const a = googleTailPalette[index];
    const b = googleTailPalette[index + 1];
    const r = Math.round(a[0] + (b[0] - a[0]) * f);
    const g = Math.round(a[1] + (b[1] - a[1]) * f);
    const bl = Math.round(a[2] + (b[2] - a[2]) * f);
    return `rgb(${r}, ${g}, ${bl})`;
}

const SVG_NS = "http://www.w3.org/2000/svg";
const XLINK_NS = "http://www.w3.org/1999/xlink";

let appleWhole = null;
let appleCircuit = null;
let appleTrace = null;
let appleBite = null;
let appleCore = null;
let appleChipPins = [];
let appleNetwork = [];
let appleNodes = [];
let colaWhole = null;
let colaCut = null;
let colaLeaf = null;
let colaLeafHalves = [];
let colaLeafVeins = null;
let mcdArches = [];
let mcdArchesGroup = null;
let mcdMorphs = [];
const MCD_RIBBON_SAMPLES = 96;
let nikeMorph = null;
const NIKE_WING_SAMPLES = 128;
let amazonLetters = [];
let amazonSmile = [];
let amazonConnector = [];
let amazonRiver = null;
const AMAZON_RIVER_SAMPLES = 256;
let amazonBaseline = 0;
let amazonMorph = 0;
let amazonArrowTarget = 0;

const hoverState = { apple: false, cola: false, mcd: false, nike: false, amazon: false, google: false };
const activation = { apple: 0, cola: 0, mcd: 0, nike: 0, amazon: 0, google: 0 };
let clipCounter = 0;

function setup() {
    noCanvas();

    applePath = document.getElementById('apple-body');
    colaPath = document.getElementById('cola-path');
    mcdPath = document.getElementById('mcd-path');
    nikePath = document.getElementById('nike-path');
    amazonGroup = document.getElementById('amazon-group');

    setupApple();
    setupCola();
    setupMcDonalds();
    setupNike();
    setupAmazon();
    setupGoogle();

    bindHover('apple', 'apple-logo');
    bindHover('cola', 'coca-logo');
    bindHover('mcd', 'mcd-logo');
    bindHover('nike', 'nike-logo');
    bindHover('amazon', 'amazon-logo');
    bindHover('google', 'google-logo');
}

function draw() {
    animateApple();
    animateCola();
    animateMcDonalds();
    animateNike();
    animateAmazon();
    animateGoogle();
}

function ensureDefs(svg) {
    let defs = svg.querySelector('defs');
    if (!defs) {
        defs = document.createElementNS(SVG_NS, 'defs');
        svg.insertBefore(defs, svg.firstChild);
    }
    return defs;
}

function moveToDefs(svg, element) {
    if (!svg || !element) return;
    ensureDefs(svg).appendChild(element);
}

function addClip(svg, x, y, width, height) {
    const id = `clip-${svg.id}-${clipCounter++}`;
    const clip = document.createElementNS(SVG_NS, 'clipPath');
    clip.setAttribute('id', id);

    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', x);
    rect.setAttribute('y', y);
    rect.setAttribute('width', width);
    rect.setAttribute('height', height);

    clip.appendChild(rect);
    ensureDefs(svg).appendChild(clip);
    return id;
}

function addUse(sourceId, clipId) {
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', `#${sourceId}`);
    use.setAttributeNS(XLINK_NS, 'xlink:href', `#${sourceId}`);
    use.setAttribute('clip-path', `url(#${clipId})`);
    return use;
}

function bindHover(key, svgId) {
    const svg = document.getElementById(svgId);
    if (!svg) return;
    const target = svg.closest('.logo-card, .preview-card') || svg;
    target.addEventListener('pointerenter', () => { hoverState[key] = true; });
    target.addEventListener('pointerleave', () => { hoverState[key] = false; });
}

function setupApple() {
    if (!applePath) return;
    const svg = document.getElementById('apple-logo');
    if (!svg) return;

    appleWhole = document.createElementNS(SVG_NS, 'use');
    appleWhole.setAttribute('id', 'apple-whole');
    appleWhole.setAttribute('href', '#apple-body');
    appleWhole.setAttributeNS(XLINK_NS, 'xlink:href', '#apple-body');
    svg.appendChild(appleWhole);

    appleCircuit = document.getElementById('apple-circuit');
    if (appleCircuit) {
        const glowEl = applePath.cloneNode(true);
        glowEl.removeAttribute('id');
        glowEl.removeAttribute('fill');
        glowEl.setAttribute('fill', 'none');
        glowEl.setAttribute('stroke', '#333');
        glowEl.setAttribute('stroke-width', '22');
        glowEl.setAttribute('class', 'apple-trace-glow');
        glowEl.style.filter = 'blur(9px)';
        glowEl.style.opacity = '0';
        appleCircuit.insertBefore(glowEl, appleCircuit.firstChild);

        const traceEl = applePath.cloneNode(true);
        traceEl.removeAttribute('id');
        traceEl.removeAttribute('fill');
        traceEl.setAttribute('fill', 'none');
        traceEl.setAttribute('stroke', '#333');
        traceEl.setAttribute('stroke-width', '6');
        traceEl.setAttribute('class', 'apple-trace');
        appleCircuit.insertBefore(traceEl, glowEl.nextSibling);
        appleTrace = { el: traceEl, glow: glowEl, length: traceEl.getTotalLength() };

        const sparkEl = applePath.cloneNode(true);
        sparkEl.removeAttribute('id');
        sparkEl.removeAttribute('fill');
        sparkEl.setAttribute('fill', 'none');
        sparkEl.setAttribute('stroke', '#333');
        sparkEl.setAttribute('stroke-width', '12');
        sparkEl.setAttribute('class', 'apple-trace-spark');
        sparkEl.style.filter = 'blur(5px)';
        sparkEl.style.opacity = '0';
        appleCircuit.insertBefore(sparkEl, traceEl.nextSibling);
        appleTrace.spark = sparkEl;

        const bite = document.createElementNS(SVG_NS, 'g');
        bite.setAttribute('class', 'apple-bite');
        bite.setAttribute('transform', 'translate(690 340)');

        const link = document.createElementNS(SVG_NS, 'path');
        link.setAttribute('d', 'M 0 0 L 98 0');
        link.setAttribute('fill', 'none');
        link.setAttribute('stroke', '#333');
        link.setAttribute('stroke-width', '3');
        link.setAttribute('class', 'apple-bite-link');
        bite.appendChild(link);

        const blur = document.createElementNS(SVG_NS, 'circle');
        blur.setAttribute('r', '24');
        blur.setAttribute('fill', '#333');
        blur.setAttribute('class', 'apple-bite-blur');
        blur.style.filter = 'blur(12px)';
        blur.style.transformBox = 'fill-box';
        blur.style.transformOrigin = 'center';
        bite.appendChild(blur);

        const core = document.createElementNS(SVG_NS, 'circle');
        core.setAttribute('r', '7');
        core.setAttribute('fill', '#333');
        core.setAttribute('class', 'apple-bite-core');
        bite.appendChild(core);

        appleCircuit.insertBefore(bite, traceEl);
        appleBite = { el: bite, link: link, blur: blur, core: core };

        const nodesHost = document.getElementById('apple-nodes') || appleCircuit;
        const count = 36;
        for (let i = 0; i < count; i++) {
            const point = applePath.getPointAtLength(appleTrace.length * i / count);
            const holder = document.createElementNS(SVG_NS, 'g');
            holder.setAttribute('transform', `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)})`);
            const scale = document.createElementNS(SVG_NS, 'g');
            scale.setAttribute('class', 'apple-node');
            scale.style.transformBox = 'fill-box';
            scale.style.transformOrigin = 'center';

            const ring = document.createElementNS(SVG_NS, 'circle');
            ring.setAttribute('r', '11');
            ring.setAttribute('fill', 'none');
            ring.setAttribute('stroke', '#333');
            ring.setAttribute('stroke-width', '3');
            ring.setAttribute('class', 'apple-node-ring');

            const core = document.createElementNS(SVG_NS, 'circle');
            core.setAttribute('r', '4');
            core.setAttribute('fill', '#333');
            core.setAttribute('stroke', 'none');
            core.setAttribute('class', 'apple-node-core');

            scale.appendChild(ring);
            scale.appendChild(core);
            holder.appendChild(scale);
            nodesHost.appendChild(holder);
            appleNodes.push({ el: scale, ring: ring, core: core, point: point, phase: i / count });
        }

        const hub = document.createElementNS(SVG_NS, 'g');
        hub.setAttribute('id', 'apple-core');
        hub.setAttribute('class', 'apple-core');
        const outer = document.createElementNS(SVG_NS, 'rect');
        outer.setAttribute('x', '464');
        outer.setAttribute('y', '444');
        outer.setAttribute('width', '112');
        outer.setAttribute('height', '112');
        outer.setAttribute('fill', '#333');
        outer.setAttribute('stroke', 'none');
        outer.setAttribute('class', 'apple-core-outer');
        const inner = document.createElementNS(SVG_NS, 'rect');
        inner.setAttribute('x', '492');
        inner.setAttribute('y', '472');
        inner.setAttribute('width', '56');
        inner.setAttribute('height', '56');
        inner.setAttribute('fill', '#333');
        inner.setAttribute('class', 'apple-core-inner');
        inner.style.transformBox = 'fill-box';
        inner.style.transformOrigin = 'center';
        hub.appendChild(outer);
        hub.appendChild(inner);

        const pinsPerSide = 10;
        ['top', 'right', 'bottom', 'left'].forEach((side) => {
            for (let slot = 0; slot < pinsPerSide; slot++) {
                const t = slot / (pinsPerSide - 1);
                let edge;
                let tip;
                if (side === 'top') {
                    edge = { x: 476 + t * 88, y: 444 };
                    tip = { x: edge.x, y: 426 };
                } else if (side === 'right') {
                    edge = { x: 576, y: 456 + t * 88 };
                    tip = { x: 594, y: edge.y };
                } else if (side === 'bottom') {
                    edge = { x: 564 - t * 88, y: 556 };
                    tip = { x: edge.x, y: 574 };
                } else {
                    edge = { x: 464, y: 544 - t * 88 };
                    tip = { x: 446, y: edge.y };
                }
                const pin = document.createElementNS(SVG_NS, 'path');
                pin.setAttribute('d', `M ${edge.x.toFixed(2)} ${edge.y.toFixed(2)} L ${tip.x.toFixed(2)} ${tip.y.toFixed(2)}`);
                pin.setAttribute('fill', 'none');
                pin.setAttribute('stroke', '#333');
                pin.setAttribute('stroke-width', '5');
                pin.setAttribute('class', 'apple-core-pin');
                hub.appendChild(pin);
                appleChipPins.push({ el: pin, side: side, slot: slot, point: tip });
            }
        });

        appleCircuit.insertBefore(hub, traceEl);
        appleCore = { el: hub, outer: outer, inner: inner };

        const networkHost = document.createElementNS(SVG_NS, 'g');
        networkHost.setAttribute('id', 'apple-network');
        networkHost.setAttribute('class', 'apple-network');
        const center = { x: 520, y: 500 };
        const half = 56;
        const groups = { top: [], right: [], bottom: [], left: [] };
        for (let i = 0; i <= 28; i++) {
            const point = appleNodes[i].point;
            const dx = point.x - center.x;
            const dy = point.y - center.y;
            const side = Math.abs(dx) > Math.abs(dy)
                ? (dx > 0 ? 'right' : 'left')
                : (dy > 0 ? 'bottom' : 'top');
            groups[side].push({ index: i, point: point });
        }
        const ordered = [];
        ['top', 'right', 'bottom', 'left'].forEach((side) => {
            const list = groups[side];
            if (side === 'top' || side === 'right') {
                list.sort((a, b) => side === 'top' ? a.point.x - b.point.x : a.point.y - b.point.y);
            } else {
                list.sort((a, b) => side === 'bottom' ? b.point.x - a.point.x : b.point.y - a.point.y);
            }
            list.forEach((item, position) => {
                const slot = list.length === 1 ? 4 : Math.round(position * (pinsPerSide - 1) / (list.length - 1));
                const pin = appleChipPins.find((candidate) => candidate.side === side && candidate.slot === slot);
                ordered.push({ target: item.point, index: item.index, pin: pin, side: side, rank: position });
            });
        });
        ordered.forEach((branchData, index) => {
            const target = branchData.target;
            const start = branchData.pin.point;
            const busLength = 26 + branchData.rank * 12;
            let busEnd;
            if (branchData.side === 'right') {
                busEnd = { x: start.x + busLength, y: start.y };
            } else if (branchData.side === 'left') {
                busEnd = { x: start.x - busLength, y: start.y };
            } else if (branchData.side === 'top') {
                busEnd = { x: start.x, y: start.y - busLength };
            } else {
                busEnd = { x: start.x, y: start.y + busLength };
            }
            const previous = appleNodes[(branchData.index - 1 + 29) % 29].point;
            const next = appleNodes[(branchData.index + 1) % 29].point;
            let normalX = -(next.y - previous.y);
            let normalY = next.x - previous.x;
            if (normalX * (center.x - target.x) + normalY * (center.y - target.y) < 0) {
                normalX = -normalX;
                normalY = -normalY;
            }
            const finalDir = Math.abs(normalX) >= Math.abs(normalY)
                ? { x: -Math.sign(normalX), y: 0 }
                : { x: 0, y: -Math.sign(normalY) };
            const rawX = target.x - busEnd.x;
            const rawY = target.y - busEnd.y;
            let finalLength = 30;
            if ((branchData.side === 'right' || branchData.side === 'left') && finalDir.x !== 0) {
                const diagBudget = Math.max(12, Math.min(Math.abs(rawY) - 12, Math.abs(rawX) - 30));
                finalLength = Math.max(30, Math.abs(rawX) - diagBudget);
            } else if ((branchData.side === 'top' || branchData.side === 'bottom') && finalDir.y !== 0) {
                const diagBudget = Math.max(12, Math.min(Math.abs(rawX) - 12, Math.abs(rawY) - 30));
                finalLength = Math.max(30, Math.abs(rawY) - diagBudget);
            }
            const approach = { x: target.x - finalDir.x * finalLength, y: target.y - finalDir.y * finalLength };
            const remX = approach.x - busEnd.x;
            const remY = approach.y - busEnd.y;
            let laneEnd;
            if (branchData.side === 'right' || branchData.side === 'left') {
                const diag = Math.abs(remX);
                laneEnd = { x: busEnd.x, y: approach.y - Math.sign(remY) * diag };
            } else {
                const diag = Math.abs(remY);
                laneEnd = { x: approach.x - Math.sign(remX) * diag, y: busEnd.y };
            }
            const diagPoint = approach;
            const d = `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} L ${busEnd.x.toFixed(2)} ${busEnd.y.toFixed(2)} L ${laneEnd.x.toFixed(2)} ${laneEnd.y.toFixed(2)} L ${diagPoint.x.toFixed(2)} ${diagPoint.y.toFixed(2)} L ${target.x.toFixed(2)} ${target.y.toFixed(2)}`;

            const glow = document.createElementNS(SVG_NS, 'path');
            glow.setAttribute('d', d);
            glow.setAttribute('fill', 'none');
            glow.setAttribute('stroke', '#333');
            glow.setAttribute('stroke-width', '10');
            glow.setAttribute('class', 'apple-net-glow');
            glow.style.filter = 'blur(4px)';
            glow.style.opacity = '0';

            const line = document.createElementNS(SVG_NS, 'path');
            line.setAttribute('d', d);
            line.setAttribute('fill', 'none');
            line.setAttribute('stroke', '#333');
            line.setAttribute('stroke-width', '3');
            line.setAttribute('class', 'apple-net-line');
            line.style.opacity = '0';

            const pad = document.createElementNS(SVG_NS, 'circle');
            pad.setAttribute('cx', start.x.toFixed(2));
            pad.setAttribute('cy', start.y.toFixed(2));
            pad.setAttribute('r', '5');
            pad.setAttribute('fill', '#333');
            pad.setAttribute('class', 'apple-net-pad');
            pad.style.opacity = '0';

            const junction = document.createElementNS(SVG_NS, 'circle');
            junction.setAttribute('cx', laneEnd.x.toFixed(2));
            junction.setAttribute('cy', laneEnd.y.toFixed(2));
            junction.setAttribute('r', '4');
            junction.setAttribute('fill', 'none');
            junction.setAttribute('stroke', '#333');
            junction.setAttribute('stroke-width', '2');
            junction.setAttribute('class', 'apple-net-junction');
            junction.style.opacity = '0';

            networkHost.appendChild(glow);
            networkHost.appendChild(line);
            networkHost.appendChild(pad);
            networkHost.appendChild(junction);
            appleNetwork.push({ glow: glow, line: line, pad: pad, junction: junction, length: 0, phase: index / ordered.length });
        });
        appleCircuit.insertBefore(networkHost, traceEl);
        appleNetwork.forEach((branch) => {
            branch.length = branch.line.getTotalLength();
        });
    }

    moveToDefs(svg, applePath);
}

function setupCola() {
    if (!colaPath) return;
    const svg = document.getElementById('coca-logo');
    if (!svg) return;

    colaWhole = svg.querySelector('#cola-whole');
    colaCut = svg.querySelector('#cola-o-cut');
    colaLeaf = svg.querySelector('#cola-leaf');
    colaLeafVeins = svg.querySelector('.cola-leaf-veins');
    colaLeafHalves = Array.from(svg.querySelectorAll('.cola-leaf-half'));

    moveToDefs(svg, colaPath);
}

function samplePathCenterline(d, count) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    const length = path.getTotalLength();
    const points = [];
    for (let i = 0; i < count; i++) {
        const point = path.getPointAtLength(length * i / (count - 1));
        points.push({ x: point.x, y: point.y });
    }
    return points;
}

function ribbonPolygon(centerline, halfWidths) {
    const left = [];
    const right = [];
    for (let i = 0; i < centerline.length; i++) {
        const previous = centerline[Math.max(0, i - 1)];
        const next = centerline[Math.min(centerline.length - 1, i + 1)];
        let tx = next.x - previous.x;
        let ty = next.y - previous.y;
        const length = Math.hypot(tx, ty) || 1;
        tx /= length;
        ty /= length;
        const nx = -ty;
        const ny = tx;
        const width = Array.isArray(halfWidths) ? halfWidths[i] : halfWidths;
        left.push({ x: centerline[i].x + nx * width, y: centerline[i].y + ny * width });
        right.push({ x: centerline[i].x - nx * width, y: centerline[i].y - ny * width });
    }
    return left.concat(right.reverse());
}

function pointsToPath(points) {
    const commands = points.map(point => `${point.x.toFixed(2)} ${point.y.toFixed(2)}`);
    return `M ${commands.join(' L ')} Z`;
}

function setupMcDonalds() {
    if (!mcdPath) return;
    const svg = document.getElementById('mcd-logo');
    if (!svg) return;

    mcdArchesGroup = document.getElementById('mcd-arches');
    mcdArches = Array.from(svg.querySelectorAll('.mcd-arch')).map(group => ({
        el: group,
        cx: Number(group.dataset.cx),
        baseY: Number(group.dataset.base || 238.5)
    }));

    mcdMorphs = mcdArches.map(arch => {
        const paths = Array.from(arch.el.querySelectorAll('path'));
        const sourceD = arch.cx === 77
            ? 'M18.3 237.5 C18.3 118 45 9.5 77.4 9.5 C109.8 9.5 136.4 118 136.4 220.7'
            : 'M136.4 220.7 C136.4 118 164 9.5 195.7 9.5 C227.4 9.5 255 118 255 237.6';
        const sourceCenterline = samplePathCenterline(sourceD, MCD_RIBBON_SAMPLES);
        const targetCenterline = samplePathCenterline(paths[2].getAttribute('d'), MCD_RIBBON_SAMPLES);
        const sourceWidths = sourceCenterline.map((point, i) => 8 + 9 * Math.abs(2 * i / (MCD_RIBBON_SAMPLES - 1) - 1));
        const targetWidths = [5, 9, 5].map(width => sourceCenterline.map(() => width));
        const depth = arch.el.querySelector('.mcd-depth');
        return {
            paths,
            sourceCenterline,
            targetCenterline,
            sourceWidths,
            targetWidths,
            depth,
            cx: arch.cx,
            baseY: arch.baseY,
            depthX: depth ? Number(depth.dataset.depthX || 0) : 0,
            depthY: depth ? Number(depth.dataset.depthY || 0) : 0,
            depthScale: depth ? Number(depth.dataset.depthScale || 1) : 1,
            backX: Number(paths[0].dataset.backX || 0),
            backY: Number(paths[0].dataset.backY || 0)
        };
    });

    mcdMorphs.forEach(morphData => {
        morphData.paths.forEach((path, i) => {
            path.setAttribute('d', pointsToPath(ribbonPolygon(morphData.sourceCenterline, morphData.sourceWidths)));
        });
    });
}

function setupNike() {
    if (!nikePath) return;
    const svg = document.getElementById('nike-logo');
    if (!svg) return;
    const target = document.getElementById('nike-wing-edge-target');
    if (!target) return;

    const sourceD = nikePath.getAttribute('d');
    const targetD = target.getAttribute('d');
    const wing = document.createElementNS(SVG_NS, 'path');
    wing.setAttribute('id', 'nike-wing-edge-path');
    wing.setAttribute('fill', '#111');
    wing.setAttribute('d', sourceD);
    svg.appendChild(wing);

    const sourceLength = nikePath.getTotalLength();
    const targetLength = target.getTotalLength();
    const sourcePoints = [];
    const targetPoints = [];
    for (let i = 0; i < NIKE_WING_SAMPLES; i++) {
        const t = i / NIKE_WING_SAMPLES;
        sourcePoints.push(nikePath.getPointAtLength(t * sourceLength));
        targetPoints.push(target.getPointAtLength(t * targetLength));
    }

    nikeMorph = { el: wing, sourceD, targetD, sourcePoints, targetPoints };
    moveToDefs(svg, nikePath);
}

function setupAmazon() {
    if (!amazonGroup) return;
    const paths = Array.from(amazonGroup.querySelectorAll('path'));
    const svg = document.getElementById('amazon-logo');
    paths.forEach((path, index) => {
        if (index < 6) {
            amazonLetters.push(path);
            return;
        }
        if (index === 6) {
            const bbox = path.getBBox();
            amazonBaseline = bbox.y + bbox.height / 2;
            const target = document.getElementById('amazon-river-target');
            if (target) {
                const sourceD = path.getAttribute('d');
                const targetD = target.getAttribute('d');
                const sourceLength = path.getTotalLength();
                const targetLength = target.getTotalLength();
                const sourcePoints = [];
                const targetPoints = [];
                for (let i = 0; i < AMAZON_RIVER_SAMPLES; i++) {
                    const t = i / AMAZON_RIVER_SAMPLES;
                    sourcePoints.push(path.getPointAtLength(t * sourceLength));
                    targetPoints.push(target.getPointAtLength(t * targetLength));
                }
                amazonRiver = { el: path, sourceD, targetD, sourcePoints, targetPoints };
            }
        }
    });

    if (svg) {
        const card = svg.closest('.logo-card, .preview-card') || svg;
        card.addEventListener('pointerenter', () => {
            amazonArrowTarget = amazonArrowTarget ? 0 : 1;
        });
    }
}

function parseAmazonConnector(d) {
    const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
    const segments = [];
    let start = { x: 0, y: 0 };
    let x = 0;
    let y = 0;
    let index = 0;
    let command = null;

    while (index < tokens.length) {
        if (/[a-zA-Z]/.test(tokens[index])) {
            command = tokens[index++];
        }

        if (command === 'm' || command === 'M') {
            const nx = parseFloat(tokens[index++]);
            const ny = parseFloat(tokens[index++]);
            x = command === 'm' ? x + nx : nx;
            y = command === 'm' ? y + ny : ny;
            start = { x, y };
            command = null;
        } else if (command === 'c' || command === 'C') {
            const c1x = parseFloat(tokens[index++]);
            const c1y = parseFloat(tokens[index++]);
            const c2x = parseFloat(tokens[index++]);
            const c2y = parseFloat(tokens[index++]);
            const ex = parseFloat(tokens[index++]);
            const ey = parseFloat(tokens[index++]);
            const c1 = { x: command === 'c' ? x + c1x : c1x, y: command === 'c' ? y + c1y : c1y };
            const c2 = { x: command === 'c' ? x + c2x : c2x, y: command === 'c' ? y + c2y : c2y };
            const end = { x: command === 'c' ? x + ex : ex, y: command === 'c' ? y + ey : ey };
            segments.push({ c1, c2, end });
            x = end.x;
            y = end.y;
        } else {
            index++;
        }
    }

    return { start, segments };
}

function updateAmazonConnector() {
    if (amazonRiver) {
        if (amazonMorph < 0.001) {
            amazonRiver.el.setAttribute('d', amazonRiver.sourceD);
        } else if (amazonMorph > 0.999) {
            amazonRiver.el.setAttribute('d', amazonRiver.targetD);
        } else {
            const points = amazonRiver.sourcePoints.map((point, index) => ({
                x: lerp(point.x, amazonRiver.targetPoints[index].x, amazonMorph),
                y: lerp(point.y, amazonRiver.targetPoints[index].y, amazonMorph)
            }));
            amazonRiver.el.setAttribute('d', pointsToPath(points));
        }
    }
}

function setupGoogle() {
    const gIds = ["g1", "o1", "o2", "g2", "l1", "e1"];
    gIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.style.transformBox = 'fill-box';
            el.style.transformOrigin = 'center';
            googleLetters.push(el);
        }
    });
    googleGoogol = document.getElementById('g-googol');
    googleOne = document.getElementById('g-googol-1');
    const tailGroup = document.getElementById('g-googol-tail');
    if (tailGroup) {
        const source = document.getElementById('o1');
        if (source) {
            const d = source.getAttribute('d');
            tailGroup.innerHTML = '';
            const count = 32;
            const start = 96;
            const step = 48;
            for (let i = 0; i < count; i++) {
                const glyph = document.createElementNS(SVG_NS, 'path');
                glyph.setAttribute('d', d);
                glyph.setAttribute('transform', `translate(${(start + i * step).toFixed(2)} 0)`);
                tailGroup.appendChild(glyph);
            }
        }
        googleTail = Array.from(tailGroup.querySelectorAll('path'));
    }
}

function animateApple() {
    activation.apple = lerp(activation.apple, hoverState.apple ? 1 : 0, 0.08);
    if (!hoverState.apple && activation.apple < 0.001) activation.apple = 0;
    if (hoverState.apple && activation.apple > 0.999) activation.apple = 1;
    const a = activation.apple;

    if (appleWhole) appleWhole.style.opacity = String(1 - a);
    if (!appleCircuit) return;

    appleCircuit.style.opacity = String(a);

    const charge = constrain(a / 0.3, 0, 1);
    const flow = constrain((a - 0.15) / 0.85, 0, 1);

    if (appleCore) {
        appleCore.el.style.opacity = String(charge);
        appleCore.inner.style.transform = `scale(${(0.7 + 0.3 * charge).toFixed(3)})`;
        appleChipPins.forEach((pin) => {
            pin.el.style.opacity = String(charge);
        });
    }

    if (appleBite) {
        appleBite.el.style.opacity = String(charge);
        appleBite.link.style.opacity = String(charge);
        appleBite.core.style.opacity = String(charge);
        appleBite.blur.style.opacity = String(charge);
        appleBite.blur.style.transform = `scale(${(0.6 + 0.6 * charge).toFixed(3)})`;
    }

    if (appleTrace) {
        const offset = appleTrace.length * (1 - flow);
        appleTrace.el.style.strokeDasharray = String(appleTrace.length);
        appleTrace.el.style.strokeDashoffset = String(offset);
        appleTrace.el.style.opacity = String(flow > 0 ? 1 : 0);
        appleTrace.glow.style.strokeDasharray = String(appleTrace.length);
        appleTrace.glow.style.strokeDashoffset = String(offset);
        appleTrace.glow.style.opacity = String(flow * 0.35);
        appleTrace.spark.style.strokeDasharray = `140 ${appleTrace.length}`;
        appleTrace.spark.style.strokeDashoffset = String(-((frameCount * 14) % appleTrace.length));
        appleTrace.spark.style.opacity = String(flow * 0.55);
    }

    appleNetwork.forEach((branch) => {
        const branchFlow = constrain((flow - branch.phase * 0.5) / 0.35, 0, 1);
        const offset = branch.length * (1 - branchFlow);
        branch.line.style.strokeDasharray = String(branch.length);
        branch.line.style.strokeDashoffset = String(offset);
        branch.line.style.opacity = String(branchFlow > 0 ? 1 : 0);
        branch.glow.style.strokeDasharray = String(branch.length);
        branch.glow.style.strokeDashoffset = String(offset);
        branch.glow.style.opacity = String(branchFlow * 0.4);
        branch.pad.style.opacity = String(branchFlow);
        branch.junction.style.opacity = String(constrain((branchFlow - 0.2) / 0.3, 0, 1));
    });

    appleNodes.forEach((node) => {
        const draw = constrain((flow - node.phase * 0.85) / 0.15, 0, 1);
        node.el.style.transform = `scale(${(0.6 + 0.4 * charge).toFixed(3)})`;
        node.ring.style.opacity = String(charge);
        node.core.style.opacity = String(draw);
    });
}

function animateCola() {
    if (!colaWhole || !colaCut || !colaLeaf) return;
    activation.cola = lerp(activation.cola, hoverState.cola ? 1 : 0, 0.08);
    const a = activation.cola;
    const cut = constrain(a / 0.55, 0, 1);
    const open = constrain((a - 0.25) / 0.75, 0, 1);
    const sway = sin(frameCount * 0.035);
    const flutter = sin(frameCount * 0.06 + 0.8);

    colaCut.setAttribute('transform', `scale(${cut.toFixed(3)})`);
    colaLeaf.setAttribute('opacity', cut.toFixed(3));
    colaLeaf.setAttribute('transform', `translate(112 89) rotate(${(33 + sway * 2 * a).toFixed(2)})`);

    colaLeafHalves.forEach((half, index) => {
        const dir = index === 0 ? 1 : -1;
        const angle = dir * 34 * (1 - open) + dir * sway * 2 * a + flutter * 1.5 * a;
        half.setAttribute('transform', `rotate(${angle.toFixed(2)} 0 52)`);
    });

    if (colaLeafVeins) {
        colaLeafVeins.setAttribute('opacity', open.toFixed(3));
    }
}

function animateMcDonalds() {
    if (!mcdPath) return;
    activation.mcd = lerp(activation.mcd, hoverState.mcd ? 1 : 0, 0.08);
    if (hoverState.mcd && activation.mcd > 0.995) activation.mcd = 1;
    if (!hoverState.mcd && activation.mcd < 0.005) activation.mcd = 0;
    const a = activation.mcd;
    const rawMorph = constrain(a / 0.72, 0, 1);
    const morph = rawMorph * rawMorph * (3 - 2 * rawMorph);

    mcdPath.style.opacity = String(1 - constrain(a / 0.22, 0, 1));

    if (mcdArchesGroup) {
        mcdArchesGroup.setAttribute('opacity', a > 0 ? '1' : '0');
    }

    mcdMorphs.forEach(morphData => {
        const centerline = morphData.sourceCenterline.map((point, i) => ({
            x: point.x + (morphData.targetCenterline[i].x - point.x) * morph,
            y: point.y + (morphData.targetCenterline[i].y - point.y) * morph
        }));
        morphData.paths.forEach((path, layerIndex) => {
            const widths = morphData.sourceWidths.map((width, i) => width + (morphData.targetWidths[layerIndex][i] - width) * morph);
            path.setAttribute('d', pointsToPath(ribbonPolygon(centerline, widths)));
        });
        if (morphData.depth) {
            const scale = 1 + (morphData.depthScale - 1) * morph;
            morphData.depth.setAttribute('transform', `translate(${(morphData.depthX * morph).toFixed(2)} ${(morphData.depthY * morph).toFixed(2)}) translate(${morphData.cx} ${morphData.baseY}) scale(${scale.toFixed(3)}) translate(${-morphData.cx} ${-morphData.baseY})`);
        }
        morphData.paths[0].setAttribute('transform', `translate(${(morphData.backX * morph).toFixed(2)} ${(morphData.backY * morph).toFixed(2)})`);
        morphData.paths[0].style.opacity = (0.85 * rawMorph).toFixed(3);
        morphData.paths[1].style.opacity = (0.25 * rawMorph).toFixed(3);
        morphData.paths[2].style.opacity = constrain(a / 0.08, 0, 1).toFixed(3);
    });

    mcdArches.forEach(arch => {
        arch.el.setAttribute('opacity', '1');
        arch.el.setAttribute('transform', `translate(${arch.cx} ${arch.baseY}) translate(${-arch.cx} ${-arch.baseY})`);
    });
}

function animateNike() {
    if (!nikeMorph) return;
    activation.nike = lerp(activation.nike, hoverState.nike ? 1 : 0, 0.08);
    const a = activation.nike;

    if (a <= 0.001) {
        nikeMorph.el.setAttribute('d', nikeMorph.sourceD);
        return;
    }
    if (a >= 0.999) {
        nikeMorph.el.setAttribute('d', nikeMorph.targetD);
        return;
    }

    const p = a * a * (3 - 2 * a);
    const points = nikeMorph.sourcePoints.map((source, i) => ({
        x: lerp(source.x, nikeMorph.targetPoints[i].x, p),
        y: lerp(source.y, nikeMorph.targetPoints[i].y, p)
    }));
    nikeMorph.el.setAttribute('d', pointsToPath(points));
}

function animateAmazon() {
    if (amazonLetters.length === 0 && amazonSmile.length === 0) return;
    amazonMorph = lerp(amazonMorph, amazonArrowTarget, 0.08);
    updateAmazonConnector();
}

function animateGoogle() {
    if (googleLetters.length === 0) return;
    activation.google = lerp(activation.google, hoverState.google ? 1 : 0, 0.08);
    const a = activation.google;
    const reveal = constrain(a * 1.25, 0, 1);
    const fade = constrain((a - 0.05) / 0.8, 0, 1);

    googleLetters.forEach((letter, index) => {
        if (index === 0) {
            letter.style.opacity = String(1 - a);
        } else if (index < 3) {
            letter.style.opacity = '1';
        } else {
            letter.style.opacity = String(1 - fade);
            letter.style.transform = `translate(${(reveal * 292).toFixed(2)}px, 0)`;
        }
    });

    if (googleGoogol) googleGoogol.style.opacity = String(a);
    if (googleOne) googleOne.style.opacity = String(constrain(a * 1.4, 0, 1));
    googleTail.forEach((glyph, index) => {
        const local = constrain(a * 1.3 - index * 0.012, 0, 1);
        const norm = constrain(index / 10, 0, 1);
        const blur = Math.pow(norm, 1.3) * 3.2;
        const baseOpacity = 1 - norm * 0.8;
        glyph.style.opacity = String(local * baseOpacity);
        glyph.style.fill = googleTailColor(norm * 0.75);
        glyph.style.filter = blur > 0.01 ? `blur(${blur.toFixed(2)}px)` : 'none';
    });
}
