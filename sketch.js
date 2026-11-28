let applePath, colaPath, mcdPath, nikePath, amazonGroup;
let googleLetters = [];
let googlePrism = null;
const googleColors = ["#4285F4", "#EA4335", "#FBBC05", "#34A853"];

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
let nikeFragments = [];
let nikePivot = { x: 0, y: 0 };
let amazonLetters = [];
let amazonSmile = [];
let amazonConnector = [];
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
}

function setupNike() {
    if (!nikePath) return;
    const svg = document.getElementById('nike-logo');
    if (!svg) return;

    const bbox = nikePath.getBBox();
    const slices = 12;
    const overlap = 14;
    const sliceW = bbox.width / slices;
    const group = document.createElementNS(SVG_NS, 'g');
    group.setAttribute('id', 'nike-fragments');
    svg.appendChild(group);

    for (let i = 0; i < slices; i++) {
        const x = bbox.x + i * sliceW - overlap / 2;
        const y = bbox.y - 10;
        const clipId = addClip(svg, x, y, sliceW + overlap, bbox.height + 20);
        const use = addUse('nike-path', clipId);
        const wrapper = document.createElementNS(SVG_NS, 'g');
        wrapper.appendChild(use);
        group.appendChild(wrapper);
        const t = (slices - 1 - i) / (slices - 1);
        nikeFragments.push({
            el: wrapper,
            spread: t * 22,
            lift: t * 18,
            drift: (i - slices / 2) * 0.6
        });
    }

    nikePivot = { x: bbox.x + bbox.width * 0.1, y: bbox.y + bbox.height * 0.86 };
    moveToDefs(svg, nikePath);
}

function setupAmazon() {
    if (!amazonGroup) return;
    const paths = Array.from(amazonGroup.querySelectorAll('path'));
    paths.forEach((path, index) => {
        if (index < 6) {
            amazonLetters.push(path);
        } else {
            amazonSmile.push(path);
            const connector = parseAmazonConnector(path.getAttribute('d'));
            const points = [connector.start];
            connector.segments.forEach((segment) => {
                points.push(segment.c1, segment.c2, segment.end);
            });
            const isBand = index === 6;
            let targets = null;
            if (isBand) {
                const bbox = path.getBBox();
                amazonBaseline = bbox.y + bbox.height / 2;
                const halfThickness = bbox.height * 0.17;
                const top = amazonBaseline - halfThickness;
                const bottom = amazonBaseline + halfThickness;
                targets = [
                    amazonBaseline,
                    bottom, bottom, bottom,
                    bottom, bottom, bottom,
                    bottom, top, top,
                    top, top, top,
                    top, top, top,
                    top, top, amazonBaseline
                ];
            }
            amazonConnector.push({
                el: path,
                points,
                straight: isBand,
                targets,
                flatten: isBand ? 0 : 0.42
            });
        }
    });

    const svg = document.getElementById('amazon-logo');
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
    if (amazonConnector.length === 0) return;

    amazonConnector.forEach((item) => {
        const yValues = item.points.map((point, index) => {
            if (item.straight) {
                const target = item.targets[index];
                return point.y + (target - point.y) * amazonMorph;
            }
            const scale = 1 - item.flatten * amazonMorph;
            return amazonBaseline + (point.y - amazonBaseline) * scale;
        });
        let d = `M ${item.points[0].x.toFixed(2)} ${yValues[0].toFixed(2)}`;

        for (let i = 1; i < item.points.length; i += 3) {
            d += ` C ${item.points[i].x.toFixed(2)} ${yValues[i].toFixed(2)}`
                + ` ${item.points[i + 1].x.toFixed(2)} ${yValues[i + 1].toFixed(2)}`
                + ` ${item.points[i + 2].x.toFixed(2)} ${yValues[i + 2].toFixed(2)}`;
        }

        item.el.setAttribute('d', d);
    });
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
    googlePrism = document.getElementById('g-prism');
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
    const fade = constrain(a / 0.55, 0, 1);
    const archAlpha = constrain(a / 0.45, 0, 1);
    const open = constrain((a - 0.15) / 0.85, 0, 1);
    const sx = 0.06 + 0.94 * open;
    const sy = 0.72 + 0.28 * open;

    mcdPath.style.opacity = String(1 - fade);
    mcdPath.style.transformOrigin = '150px 200px';
    mcdPath.style.transform = `scale(${(1 - 0.06 * a).toFixed(3)}) translateY(${(8 * a).toFixed(2)}px)`;

    if (mcdArchesGroup) {
        mcdArchesGroup.setAttribute('opacity', archAlpha.toFixed(3));
    }

    mcdArches.forEach(arch => {
        arch.el.setAttribute('opacity', archAlpha.toFixed(3));
        arch.el.setAttribute('transform', `translate(${arch.cx} ${arch.baseY}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(${-arch.cx} ${-arch.baseY})`);
    });
}

function animateNike() {
    if (nikeFragments.length === 0) return;
    activation.nike = lerp(activation.nike, hoverState.nike ? 1 : 0, 0.06);
    const a = activation.nike;

    nikeFragments.forEach((fragment, index) => {
        const p = constrain(a * 1.35 - index * 0.045, 0, 1);
        const e = p * p * (3 - 2 * p);
        const angle = -fragment.spread * e;
        const lift = -fragment.lift * e;
        const dx = fragment.drift * e;
        fragment.el.setAttribute(
            'transform',
            `translate(${nikePivot.x} ${nikePivot.y}) rotate(${angle}) translate(${-nikePivot.x} ${-nikePivot.y}) translate(${dx} ${lift})`
        );
    });
}

function animateAmazon() {
    if (amazonLetters.length === 0 && amazonSmile.length === 0) return;
    amazonMorph = lerp(amazonMorph, amazonArrowTarget, 0.08);
    updateAmazonConnector();
    activation.amazon = lerp(activation.amazon, hoverState.amazon ? 1 : 0, 0.08);
    const a = activation.amazon;
    const center = (amazonLetters.length - 1) / 2;

    amazonLetters.forEach((letter, index) => {
        const dx = (index - center) * 8 * a;
        const dy = sin(frameCount * 0.06 + index * 0.8) * 6 * a;
        letter.style.transform = `translate(${dx}px, ${dy}px)`;
    });

    const smileX = sin(frameCount * 0.04) * 24 * a;
    const smileY = 12 * a + cos(frameCount * 0.05) * 3 * a;
    amazonSmile.forEach((smile) => {
        smile.style.transform = `translate(${smileX}px, ${smileY}px)`;
    });
}

function animateGoogle() {
    if (googleLetters.length === 0) return;
    activation.google = lerp(activation.google, hoverState.google ? 1 : 0, 0.08);
    const a = activation.google;

    googleLetters.forEach((letter) => {
        letter.style.opacity = String(1 - a);
        letter.style.transform = '';
    });

    if (googlePrism) {
        googlePrism.style.opacity = String(a);
    }
}
