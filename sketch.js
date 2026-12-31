let applePath, colaPath, mcdPath, nikePath, amazonGroup;
let googleLetters = [];
let googleGoogol = null;
let googleGmorph = null;
let googleTail = [];
const googleColors = ["#4285F4", "#EA4335", "#FBBC05", "#34A853"];
const googleTailPalette = [[251, 188, 5], [52, 168, 83], [66, 133, 244], [234, 67, 53], [251, 188, 5]];
const GOOGLE_G_TO_ONE_SAMPLES = 160;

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
let appleCore = null;
let appleChipPins = [];
let appleNetwork = [];
let appleNodes = [];
let colaWhole = null;
let colaCut = null;
let colaLeaf = null;
let colaLeafVeins = null;
let colaVeins = [];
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
let amazonArrowTip = null;
let amazonArrowTipMorph = null;
const AMAZON_RIVER_SAMPLES = 256;
const AMAZON_RIVER_ENLARGE = 0.12;
const AMAZON_TIP_SAMPLES = 64;
let amazonBaseline = 0;
let amazonMorph = 0;
const COLA_LEAF = {
    cx: 102,
    cy: 96,
    rotation: 33,
    gain: 1.2,
    cover: 1.12,
    sx: 1.0833,
    sy: 0.8548,
    start: [0, -62],
    curves: [
        [[18, -48], [24, -15], [23, 14]],
        [[21, 44], [12, 58], [0, 62]],
        [[-12, 58], [-21, 44], [-23, 14]],
        [[-24, -15], [-18, -48], [0, -62]]
    ]
};
COLA_LEAF.anchor = (() => {
    const r = COLA_LEAF.rotation * Math.PI / 180;
    const sy = COLA_LEAF.sy * COLA_LEAF.gain * COLA_LEAF.cover;
    return [COLA_LEAF.cx - 62 * sy * Math.sin(r), COLA_LEAF.cy + 62 * sy * Math.cos(r)];
})();

function colaMapLeafPoint(px, py, sx, sy, angle) {
    const X = sx * px;
    const Y = sy * (py - 62);
    const r = angle * Math.PI / 180;
    const cos = Math.cos(r);
    const sin = Math.sin(r);
    return [COLA_LEAF.anchor[0] + X * cos - Y * sin, COLA_LEAF.anchor[1] + X * sin + Y * cos];
}

function colaHolePath(sx, sy, angle) {
    const frame = "M -3000 -3000 H 3000 V 3000 H -3000 Z";
    if (sx <= 0.0001 || sy <= 0.0001) return frame;
    const fmt = (n) => n.toFixed(3);
    const point = (px, py) => {
        const [x, y] = colaMapLeafPoint(px, py, sx, sy, angle);
        return `${fmt(x)} ${fmt(y)}`;
    };
    let d = frame + " M " + point(COLA_LEAF.start[0], COLA_LEAF.start[1]);
    for (const curve of COLA_LEAF.curves) {
        d += " C " + curve.map(([px, py]) => point(px, py)).join(" ");
    }
    return d + " Z";
}

const hoverState = { apple: false, cola: false, mcd: false, nike: false, amazon: false, google: false };
const activation = { apple: 0, cola: 0, mcd: 0, nike: 0, amazon: 0, google: 0 };
const mirrorPairs = [];
let mirrorCounter = 0;
let clipCounter = 0;
let pendingColaRelease = null;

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

    bindHover('apple', 'apple-logo', 'apple-body');
    bindHover('cola', 'coca-logo', 'cola-path');
    bindHover('mcd', 'mcd-logo', 'mcd-path');
    bindHover('nike', 'nike-logo', 'nike-path');
    bindHover('amazon', 'amazon-logo', 'amazon-group');
    bindHover('google', 'google-logo', 'google-group');
}

function draw() {
    animateApple();
    animateCola();
    animateMcDonalds();
    animateNike();
    animateAmazon();
    animateGoogle();
    syncLiveMirrors();
    if (pendingColaRelease && activation.cola < 0.01) {
        const finish = pendingColaRelease;
        pendingColaRelease = null;
        finish();
    }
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

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function rewriteMirrorReferences(root, suffix) {
    const ids = Array.from(root.querySelectorAll('[id]')).map((el) => el.id);
    if (ids.length === 0) return;
    const map = new Map(ids.map((id) => [id, `${id}${suffix}`]));
    const pattern = ids
        .slice()
        .sort((a, b) => b.length - a.length)
        .map(escapeRegExp)
        .join('|');
    const refRegex = new RegExp(`#(${pattern})(?=[^\\w-]|$)`, 'g');
    root.querySelectorAll('[id]').forEach((el) => {
        const next = map.get(el.id);
        if (next) el.setAttribute('id', next);
    });
    [root].concat(Array.from(root.querySelectorAll('*'))).forEach((el) => {
        Array.from(el.attributes).forEach((attr) => {
            if (!attr.value || !attr.value.includes('#')) return;
            refRegex.lastIndex = 0;
            attr.value = attr.value.replace(refRegex, (match, id) => `#${map.get(id)}`);
        });
    });
}

function syncLiveMirrors() {
    mirrorPairs.forEach((pair) => {
        if (!pair.mirror.parentNode) return;
        pair.mirror.innerHTML = pair.source.innerHTML;
        rewriteMirrorReferences(pair.mirror, pair.suffix);
    });
}

function bindHover(key, svgId, sourceId) {
    const svg = document.getElementById(svgId);
    if (!svg) return;
    const source = document.getElementById(sourceId);
    if (!source) return;

    const staticId = `static-${svgId}`;
    if (!document.getElementById(staticId)) {
        const snapshot = source.cloneNode(true);
        snapshot.removeAttribute('id');
        snapshot.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
        snapshot.setAttribute('id', staticId);
        ensureDefs(svg).appendChild(snapshot);
    }

    document.querySelectorAll('use').forEach((use) => {
        if (svg.contains(use)) return;
        if (use.getAttribute('href') === `#${sourceId}`) use.setAttribute('href', `#${staticId}`);
        if (use.getAttributeNS(XLINK_NS, 'href') === `#${sourceId}`) {
            use.setAttributeNS(XLINK_NS, 'xlink:href', `#${staticId}`);
        }
    });

    const home = { parent: svg.parentNode, next: svg.nextSibling };
    const original = {
        width: svg.getAttribute('width'),
        height: svg.getAttribute('height'),
        class: svg.getAttribute('class'),
        style: svg.getAttribute('style')
    };
    let activeBox = null;
    let borrowed = [];
    let previewPlaceholder = null;

    function setAttribute(name, value) {
        if (value == null) svg.removeAttribute(name);
        else svg.setAttribute(name, value);
    }

    function applyTargetGeometry(element, target) {
        const computed = getComputedStyle(target);
        const width = parseFloat(computed.width) || parseFloat(target.getAttribute('width')) || 100;
        const height = parseFloat(computed.height) || parseFloat(target.getAttribute('height')) || 100;
        element.setAttribute('width', width.toFixed(2));
        element.setAttribute('height', height.toFixed(2));
        element.setAttribute('class', target.getAttribute('class') || '');
        element.setAttribute('style', target.getAttribute('style') || '');
        element.style.pointerEvents = 'none';
    }

    function makePreviewPlaceholder() {
        const placeholder = document.createElementNS(SVG_NS, 'svg');
        placeholder.setAttribute('viewBox', svg.getAttribute('viewBox'));
        if (original.width != null) placeholder.setAttribute('width', original.width);
        if (original.height != null) placeholder.setAttribute('height', original.height);
        if (original.class != null) placeholder.setAttribute('class', original.class);
        if (original.style != null) placeholder.setAttribute('style', original.style);
        placeholder.setAttribute('aria-hidden', 'true');
        placeholder.style.pointerEvents = 'none';
        const use = document.createElementNS(SVG_NS, 'use');
        use.setAttribute('href', `#${staticId}`);
        use.setAttributeNS(XLINK_NS, 'xlink:href', `#${staticId}`);
        placeholder.appendChild(use);
        return placeholder;
    }

    function placeAtHome() {
        if (previewPlaceholder && previewPlaceholder.parentNode) {
            previewPlaceholder.parentNode.insertBefore(svg, previewPlaceholder);
            previewPlaceholder.remove();
            previewPlaceholder = null;
        } else if (home.next && home.next.parentNode === home.parent) {
            home.parent.insertBefore(svg, home.next);
        } else {
            home.parent.appendChild(svg);
        }
        setAttribute('width', original.width);
        setAttribute('height', original.height);
        setAttribute('class', original.class);
        setAttribute('style', original.style);
    }

    function restoreBorrowedTargets() {
        borrowed.forEach((item) => {
            if (item.clone && item.clone.parentNode) item.clone.parentNode.removeChild(item.clone);
            if (item.marker && item.marker.parentNode === item.host) {
                item.host.insertBefore(item.target, item.marker);
                item.host.removeChild(item.marker);
            } else {
                item.host.appendChild(item.target);
            }
        });
        const clones = new Set(borrowed.map((item) => item.clone).filter(Boolean));
        for (let i = mirrorPairs.length - 1; i >= 0; i--) {
            if (clones.has(mirrorPairs[i].mirror)) mirrorPairs.splice(i, 1);
        }
        borrowed = [];
    }

    function finalizeRelease() {
        if (!activeBox || borrowed.length === 0) {
            hoverState[key] = false;
            return;
        }
        placeAtHome();
        restoreBorrowedTargets();
        activeBox = null;
        hoverState[key] = false;
        activation[key] = 0;
        if (key === 'amazon') amazonMorph = 0;
    }

    function release() {
        if (key === 'cola' && activeBox && borrowed.length > 0) {
            hoverState.cola = false;
            pendingColaRelease = finalizeRelease;
            return;
        }
        finalizeRelease();
    }

    function makeMirror(target) {
        const mirror = document.createElementNS(SVG_NS, 'svg');
        Array.from(target.attributes).forEach((attr) => {
            if (attr.name !== 'id') mirror.setAttribute(attr.name, attr.value);
        });
        applyTargetGeometry(mirror, target);
        mirror.setAttribute('aria-hidden', 'true');
        const suffix = `-live-${mirrorCounter++}`;
        mirror.innerHTML = svg.innerHTML;
        rewriteMirrorReferences(mirror, suffix);
        mirrorPairs.push({ source: svg, mirror, suffix });
        return mirror;
    }

    function borrow(box) {
        if (activeBox === box) {
            if (pendingColaRelease && key === 'cola') {
                pendingColaRelease = null;
                hoverState[key] = true;
            }
            return;
        }
        if (pendingColaRelease && key === 'cola') {
            const finish = pendingColaRelease;
            pendingColaRelease = null;
            finish();
        }
        const targets = Array.from(box.querySelectorAll('svg')).filter((target) => target !== svg);
        if (targets.length === 0) return;

        if (!previewPlaceholder) {
            previewPlaceholder = makePreviewPlaceholder();
            home.parent.insertBefore(previewPlaceholder, svg);
        }
        if (activeBox && borrowed.length > 0) {
            restoreBorrowedTargets();
        }

        targets.forEach((target, index) => {
            const clone = index === 0 ? null : makeMirror(target);
            const marker = document.createComment('live-logo-target');
            borrowed.push({
                target: target,
                host: target.parentNode,
                marker: marker,
                clone: clone
            });
            target.parentNode.insertBefore(marker, target);
            if (clone) {
                target.parentNode.insertBefore(clone, marker);
            } else {
                applyTargetGeometry(svg, target);
                target.parentNode.insertBefore(svg, marker);
            }
            target.parentNode.removeChild(target);
        });
        activeBox = box;
        hoverState[key] = true;
    }

    const previewCard = svg.closest(".preview-card, .preview-box");
    const previewTarget = previewCard || svg.closest(".preview-stage");
    if (previewTarget) {
        previewTarget.addEventListener("pointerenter", () => {
            if (pendingColaRelease && key === 'cola') pendingColaRelease = null;
            finalizeRelease();
            hoverState[key] = true;
        });
        previewTarget.addEventListener("pointerleave", () => {
            if (!activeBox) hoverState[key] = false;
        });
    }

    document.querySelectorAll(".spec-figure, .scene-art, .misuse-art").forEach((box) => {
        if (previewTarget && previewTarget.contains(box)) return;
        box.addEventListener("pointerenter", () => borrow(box));
        box.addEventListener("pointerleave", () => {
            if (activeBox === box) release();
        });
    });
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
    moveToDefs(svg, applePath);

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
        function appleSegs(pts) { const segs = []; for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i], pts[i + 1]]); return segs; }
        function appleOrient(p, q, r) { return (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); }
        function appleCross(a, b, c, d) { const o1 = appleOrient(a, b, c), o2 = appleOrient(a, b, d), o3 = appleOrient(c, d, a), o4 = appleOrient(c, d, b); const s1 = Math.sign(o1), s2 = Math.sign(o2), s3 = Math.sign(o3), s4 = Math.sign(o4); return s1 !== 0 && s2 !== 0 && s3 !== 0 && s4 !== 0 && s1 !== s2 && s3 !== s4; }
        function appleDistPointSeg(p, a, b) { const vx = b.x - a.x, vy = b.y - a.y; const c2 = vx * vx + vy * vy; let t = c2 ? ((p.x - a.x) * vx + (p.y - a.y) * vy) / c2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy)); }
        function appleSegDist(a, b, c, d) { let min = Infinity; for (const t of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) { const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; min = Math.min(min, appleDistPointSeg(p, c, d)); const q = { x: c.x + (d.x - c.x) * t, y: c.y + (d.y - c.y) * t }; min = Math.min(min, appleDistPointSeg(q, a, b)); } return Math.min(min, appleDistPointSeg(a, c, d), appleDistPointSeg(b, c, d), appleDistPointSeg(c, a, b), appleDistPointSeg(d, a, b)); }
        function appleInside(pts) {
            for (let i = 0; i < pts.length - 1; i++) {
                const a2 = pts[i], b2 = pts[i + 1];
                for (let t = 0.05; t < 1; t += 0.05) {
                    const p = { x: a2.x + (b2.x - a2.x) * t, y: a2.y + (b2.y - a2.y) * t };
                    if (!applePath.isPointInFill(new DOMPoint(p.x, p.y))) return false;
                }
            }
            return true;
        }
        function appleScore(pts, others) {
            let minD = Infinity, crosses = 0, near = 0;
            const segs = appleSegs(pts);
            for (let oi = 0; oi < others.length; oi++) {
                const osegs = appleSegs(others[oi]);
                for (let i = 0; i < segs.length; i++) {
                    for (let j = 0; j < osegs.length; j++) {
                        const A = segs[i][0], B = segs[i][1], C = osegs[j][0], D = osegs[j][1];
                        const shared = [A, B].some(p => [C, D].some(q => Math.hypot(p.x - q.x, p.y - q.y) < 1.5));
                        if (shared) continue;
                        if (appleCross(A, B, C, D)) crosses++;
                        const dmin = appleSegDist(A, B, C, D);
                        if (dmin < minD) minD = dmin;
                        if (dmin < 8) near++;
                    }
                }
            }
            if (others.length === 0) minD = 999;
            return { crosses: crosses, near: near, minD: minD };
        }
        function applePush(out, pts) {
            const clean = [pts[0]];
            for (let i = 1; i < pts.length; i++) { const p = pts[i], q = clean[clean.length - 1]; if (Math.hypot(p.x - q.x, p.y - q.y) > 0.2) clean.push(p); }
            if (clean.length >= 2) out.push(clean);
        }
        function appleCandidates(branchData) {
            const target = branchData.target;
            const pinStart = branchData.pin.point;
            const out = [];
            const dx0 = target.x - pinStart.x, dy0 = target.y - pinStart.y;
            const sx0 = dx0 === 0 ? 1 : Math.sign(dx0);
            const sy0 = dy0 === 0 ? 1 : Math.sign(dy0);
            for (let extra = 0; extra < 90; extra++) {
                const busLength = 18 + branchData.rank * 10 + extra * 4;
                let busEnd;
                if (branchData.side === 'right') busEnd = { x: pinStart.x + busLength, y: pinStart.y };
                else if (branchData.side === 'left') busEnd = { x: pinStart.x - busLength, y: pinStart.y };
                else if (branchData.side === 'top') busEnd = { x: pinStart.x, y: pinStart.y - busLength };
                else busEnd = { x: pinStart.x, y: pinStart.y + busLength };
                const dx = target.x - busEnd.x;
                const dy = target.y - busEnd.y;
                const sx = dx === 0 ? sx0 : Math.sign(dx);
                const sy = dy === 0 ? sy0 : Math.sign(dy);
                const minFinal = 24;
                if (branchData.side === 'right' || branchData.side === 'left') {
                    const availX = Math.max(0, Math.abs(dx) - minFinal);
                    const diag = Math.min(Math.abs(dy), availX);
                    applePush(out, [pinStart, busEnd, { x: busEnd.x, y: target.y - sy * diag }, { x: busEnd.x + sx * diag, y: target.y }, target]);
                    const diag2 = Math.min(Math.abs(dx), Math.max(0, Math.abs(dy) - minFinal));
                    applePush(out, [pinStart, busEnd, { x: target.x - sx * diag2, y: busEnd.y }, { x: target.x, y: busEnd.y + sy * diag2 }, target]);
                    applePush(out, [pinStart, busEnd, { x: busEnd.x, y: target.y }, target]);
                    applePush(out, [pinStart, busEnd, { x: target.x, y: busEnd.y }, target]);
                    const jog = 10 + (extra % 12) * 8;
                    applePush(out, [pinStart, busEnd, { x: busEnd.x, y: busEnd.y + sy * jog }, { x: target.x, y: busEnd.y + sy * jog }, target]);
                    applePush(out, [pinStart, busEnd, { x: busEnd.x, y: busEnd.y - sy * jog }, { x: target.x, y: busEnd.y - sy * jog }, target]);
                    applePush(out, [pinStart, busEnd, { x: busEnd.x, y: target.y + (extra%2===0?1:-1)*(20+extra*2) }, { x: target.x, y: target.y + (extra%2===0?1:-1)*(20+extra*2) }, target]);
                    const midY = busEnd.y + sy * Math.min(Math.abs(dy) * 0.35, 40 + extra * 2);
                    const midX = busEnd.x + sx * Math.min(Math.abs(dx) * 0.35, 30 + extra * 2);
                    applePush(out, [pinStart, busEnd, { x: busEnd.x, y: midY }, { x: busEnd.x + sx * Math.abs(target.y - midY), y: target.y }, target]);
                    applePush(out, [pinStart, busEnd, { x: midX, y: busEnd.y }, { x: midX, y: target.y - sy * Math.abs(target.x - midX) }, { x: target.x, y: target.y }, target]);
                } else {
                    const availY = Math.max(0, Math.abs(dy) - minFinal);
                    const diag = Math.min(Math.abs(dx), availY);
                    applePush(out, [pinStart, busEnd, { x: target.x - sx * diag, y: busEnd.y }, { x: target.x, y: busEnd.y + sy * diag }, target]);
                    const diag2 = Math.min(Math.abs(dy), Math.max(0, Math.abs(dx) - minFinal));
                    applePush(out, [pinStart, busEnd, { x: busEnd.x, y: target.y - sy * diag2 }, { x: busEnd.x + sx * diag2, y: target.y }, target]);
                    applePush(out, [pinStart, busEnd, { x: target.x, y: busEnd.y }, target]);
                    applePush(out, [pinStart, busEnd, { x: busEnd.x, y: target.y }, target]);
                    const jog = 10 + (extra % 10) * 8;
                    applePush(out, [pinStart, busEnd, { x: busEnd.x + sx * jog, y: busEnd.y }, { x: busEnd.x + sx * jog, y: target.y }, target]);
                    applePush(out, [pinStart, busEnd, { x: busEnd.x - sx * jog, y: busEnd.y }, { x: busEnd.x - sx * jog, y: target.y }, target]);
                    const midX = busEnd.x + sx * Math.min(Math.abs(dx) * 0.35, 40 + extra * 2);
                    const midY = busEnd.y + sy * Math.min(Math.abs(dy) * 0.35, 30 + extra * 2);
                    applePush(out, [pinStart, busEnd, { x: midX, y: busEnd.y }, { x: target.x, y: busEnd.y + sy * Math.abs(target.x - midX) }, target]);
                    applePush(out, [pinStart, busEnd, { x: busEnd.x, y: midY }, { x: target.x - sx * Math.abs(target.y - midY), y: midY }, { x: target.x, y: target.y }, target]);
                }
            }
            return out;
        }
        function applePick(branchData, others) {
            const candidates = appleCandidates(branchData).filter(appleInside);
            const pool = candidates.length ? candidates : appleCandidates(branchData);
            let best = null;
            for (let i = 0; i < pool.length; i++) {
                const pts = pool[i];
                const score = appleScore(pts, others);
                const metric = score.crosses * 1000000 + score.near * 2000 - score.minD;
                if (!best || metric < best.metric) best = { pts: pts, metric: metric, score: score };
            }
            return best ? best.pts : [branchData.pin.point, branchData.target];
        }
        const sideOrder = { left: 0, top: 1, right: 2, bottom: 3 };
        const orderedForRoute = ordered.slice().sort((a, b) => {
            if (sideOrder[a.side] !== sideOrder[b.side]) return sideOrder[a.side] - sideOrder[b.side];
            if (a.side === 'left' || a.side === 'right') return a.target.y - b.target.y || a.rank - b.rank;
            return a.target.x - b.target.x || a.rank - b.rank;
        });
        const chosenByIndex = new Map();
        let placed = [];
        orderedForRoute.forEach((branchData) => {
            const chosen = applePick(branchData, placed);
            chosenByIndex.set(branchData.index, chosen);
            placed.push(chosen);
        });
        for (let pass = 0; pass < 18; pass++) {
            let changed = false;
            for (let k = 0; k < orderedForRoute.length; k++) {
                const bd = orderedForRoute[k];
                const others = orderedForRoute.filter((_, i) => i !== k).map(o => chosenByIndex.get(o.index));
                const cur = chosenByIndex.get(bd.index);
                const curScore = appleScore(cur, others);
                if (curScore.crosses === 0 && curScore.near === 0 && curScore.minD >= 8) continue;
                const next = applePick(bd, others);
                const nextScore = appleScore(next, others);
                const curM = curScore.crosses * 1000000 + curScore.near * 2000 - curScore.minD;
                const nextM = nextScore.crosses * 1000000 + nextScore.near * 2000 - nextScore.minD;
                if (nextM < curM - 0.01) { chosenByIndex.set(bd.index, next); changed = true; }
            }
            if (!changed) break;
        }
        for (let pass = 0; pass < 20; pass++) {
            let changed = false;
            for (let i = 0; i < orderedForRoute.length; i++) {
                for (let j = i + 1; j < orderedForRoute.length; j++) {
                    const bi = orderedForRoute[i];
                    const bj = orderedForRoute[j];
                    const pi = chosenByIndex.get(bi.index);
                    const pj = chosenByIndex.get(bj.index);
                    const pairScore = appleScore(pi, [pj]);
                    if (pairScore.crosses === 0 && pairScore.near === 0) continue;
                    const others = orderedForRoute.filter((_, k) => k !== i && k !== j).map(o => chosenByIndex.get(o.index));
                    const candsI = appleCandidates(bi).filter(appleInside);
                    const candsJ = appleCandidates(bj).filter(appleInside);
                    const poolI = candsI.length ? candsI : appleCandidates(bi);
                    const poolJ = candsJ.length ? candsJ : appleCandidates(bj);
                    let best = null;
                    const limI = Math.min(poolI.length, 120);
                    const limJ = Math.min(poolJ.length, 120);
                    for (let ci = 0; ci < limI; ci++) {
                        const siBase = appleScore(poolI[ci], others);
                        if (siBase.crosses > 0) continue;
                        for (let cj = 0; cj < limJ; cj++) {
                            const sjBase = appleScore(poolJ[cj], others);
                            if (sjBase.crosses > 0) continue;
                            const si = appleScore(poolI[ci], others.concat([poolJ[cj]]));
                            const sj = appleScore(poolJ[cj], others.concat([poolI[ci]]));
                            const metric = (si.crosses + sj.crosses) * 1000000 + (si.near + sj.near) * 2000 - Math.min(si.minD, sj.minD);
                            if (!best || metric < best.metric) best = { ci: ci, cj: cj, metric: metric };
                        }
                    }
                    if (!best) {
                        for (let ci = 0; ci < limI; ci++) {
                            const siBase = appleScore(poolI[ci], others);
                            if (siBase.crosses > 2) continue;
                            for (let cj = 0; cj < limJ; cj++) {
                                const sjBase = appleScore(poolJ[cj], others);
                                if (sjBase.crosses > 2) continue;
                                const si = appleScore(poolI[ci], others.concat([poolJ[cj]]));
                                const sj = appleScore(poolJ[cj], others.concat([poolI[ci]]));
                                const metric = (si.crosses + sj.crosses) * 1000000 + (si.near + sj.near) * 2000 - Math.min(si.minD, sj.minD);
                                if (!best || metric < best.metric) best = { ci: ci, cj: cj, metric: metric };
                            }
                        }
                    }
                    if (best) {
                        const ni = poolI[best.ci];
                        const nj = poolJ[best.cj];
                        const curSi = appleScore(pi, others.concat([pj]));
                        const curSj = appleScore(pj, others.concat([pi]));
                        const curMetric = (curSi.crosses + curSj.crosses) * 1000000 + (curSi.near + curSj.near) * 2000 - Math.min(curSi.minD, curSj.minD);
                        if (best.metric < curMetric - 0.01) {
                            chosenByIndex.set(bi.index, ni);
                            chosenByIndex.set(bj.index, nj);
                            changed = true;
                        }
                    }
                }
            }
            if (!changed) break;
        }
        for (let fix = 0; fix < 80; fix++) {
            let anyCross = false;
            for (let i = 0; i < orderedForRoute.length; i++) {
                for (let j = i + 1; j < orderedForRoute.length; j++) {
                    const bi = orderedForRoute[i];
                    const bj = orderedForRoute[j];
                    const pi = chosenByIndex.get(bi.index);
                    const pj = chosenByIndex.get(bj.index);
                    const pair = appleScore(pi, [pj]);
                    if (pair.crosses === 0) continue;
                    anyCross = true;
                    const others = orderedForRoute.filter((_, k) => k !== i && k !== j).map(o => chosenByIndex.get(o.index));
                    const poolI = (appleCandidates(bi).filter(appleInside));
                    const poolJ = (appleCandidates(bj).filter(appleInside));
                    const listI = poolI.length ? poolI : appleCandidates(bi);
                    const listJ = poolJ.length ? poolJ : appleCandidates(bj);
                    let best = null;
                    for (let ci = 0; ci < listI.length; ci++) {
                        for (let cj = 0; cj < listJ.length; cj++) {
                            const si = appleScore(listI[ci], others.concat([listJ[cj]]));
                            const sj = appleScore(listJ[cj], others.concat([listI[ci]]));
                            const metric = (si.crosses + sj.crosses) * 1000000 + (si.near + sj.near) * 1000 - Math.min(si.minD, sj.minD);
                            if (!best || metric < best.metric) best = { ci: ci, cj: cj, metric: metric };
                        }
                    }
                    if (best) {
                        const ni = listI[best.ci];
                        const nj = listJ[best.cj];
                        const curSi = appleScore(pi, others.concat([pj]));
                        const curSj = appleScore(pj, others.concat([pi]));
                        const curMetric = (curSi.crosses + curSj.crosses) * 1000000 + (curSi.near + curSj.near) * 1000 - Math.min(curSi.minD, curSj.minD);
                        if (best.metric <= curMetric) {
                            chosenByIndex.set(bi.index, ni);
                            chosenByIndex.set(bj.index, nj);
                        }
                    }
                }
            }
            if (!anyCross) break;
        }
        for (let fix = 0; fix < 120; fix++) {
            let totalCross = 0;
            for (let i = 0; i < orderedForRoute.length; i++) {
                const bi = orderedForRoute[i];
                const pi = chosenByIndex.get(bi.index);
                const others = orderedForRoute.filter((_, k) => k !== i).map(o => chosenByIndex.get(o.index));
                const cur = appleScore(pi, others);
                totalCross += cur.crosses;
                if (cur.crosses === 0) continue;
                const pool = (appleCandidates(bi).filter(appleInside));
                const list = pool.length ? pool : appleCandidates(bi);
                let best = null;
                for (let c = 0; c < list.length; c++) {
                    const sc = appleScore(list[c], others);
                    const metric = sc.crosses * 1000000 + sc.near * 1000 - sc.minD;
                    if (!best || metric < best.metric) best = { c: c, metric: metric };
                }
                if (best) {
                    const curM = cur.crosses * 1000000 + cur.near * 1000 - cur.minD;
                    if (best.metric <= curM) chosenByIndex.set(bi.index, list[best.c]);
                }
            }
            if (totalCross === 0) break;
        }
        orderedForRoute.forEach((bd) => {
            const others = orderedForRoute.filter(o => o.index !== bd.index).map(o => chosenByIndex.get(o.index));
            const cur = chosenByIndex.get(bd.index);
            const curScore = appleScore(cur, others);
            if (curScore.crosses === 0 && curScore.near === 0) return;
            const next = applePick(bd, others);
            const nextScore = appleScore(next, others);
            const curM = curScore.crosses * 1000000 + curScore.near * 2000 - curScore.minD;
            const nextM = nextScore.crosses * 1000000 + nextScore.near * 2000 - nextScore.minD;
            if (nextM < curM) chosenByIndex.set(bd.index, next);
        });
        ordered.forEach((branchData, index) => {
            const start = branchData.pin.point;
            const chosen = chosenByIndex.get(branchData.index);
            const laneEnd = chosen[Math.min(2, chosen.length - 2)];
            const d = `M ${chosen.map(pt => pt.x.toFixed(2) + ' ' + pt.y.toFixed(2)).join(' L ')}`;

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
    colaVeins = Array.from(svg.querySelectorAll('.cola-leaf-veins path')).map((el) => ({
        el,
        length: el.getTotalLength(),
        from: parseFloat(el.getAttribute('data-from') || '0'),
        to: parseFloat(el.getAttribute('data-to') || '1')
    }));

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

    const extremeFraction = (path, length, findMax) => {
        let bestT = 0;
        let bestX = findMax ? -Infinity : Infinity;
        const steps = 600;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = path.getPointAtLength(t * length).x;
            if (findMax ? x > bestX : x < bestX) {
                bestX = x;
                bestT = t;
            }
        }
        return bestT;
    };
    const sourceTip = extremeFraction(nikePath, sourceLength, true);
    const targetLeft = extremeFraction(target, targetLength, false);
    const targetRight = extremeFraction(target, targetLength, true);

    const arcPoint = (path, length, start, end, dir, u) => {
        const delta = dir > 0 ? ((end - start + 1) % 1) : ((start - end + 1) % 1);
        let f = dir > 0 ? start + u * delta : start - u * delta;
        f = ((f % 1) + 1) % 1;
        return path.getPointAtLength(f * length);
    };

    const half = NIKE_WING_SAMPLES / 2;
    const sourceUpper = [];
    const sourceLower = [];
    const targetUpper = [];
    const targetLower = [];
    for (let i = 0; i < half; i++) {
        const u = i / (half - 1);
        sourceUpper.push(arcPoint(nikePath, sourceLength, 0, sourceTip, 1, u));
        sourceLower.push(arcPoint(nikePath, sourceLength, 0, sourceTip, -1, u));
        targetUpper.push(arcPoint(target, targetLength, targetLeft, targetRight, 1, u));
        targetLower.push(arcPoint(target, targetLength, targetLeft, targetRight, -1, u));
    }

    nikeMorph = { el: wing, sourceD, targetD, sourceUpper, sourceLower, targetUpper, targetLower };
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
                amazonRiver = {
                    el: path,
                    sourceD,
                    targetD,
                    sourcePoints,
                    targetPoints,
                    cx: bbox.x + bbox.width / 2,
                    cy: bbox.y
                };
            }
        }
        if (index === 7) {
            amazonArrowTip = path;
            setupAmazonArrowTip(path);
        }
    });
}

function setupAmazonArrowTip(path) {
    const sourceD = path.getAttribute('d');
    const parsed = parseAmazonConnector(sourceD);
    if (parsed.segments.length < 6) return;
    const { start, segments } = parsed;
    const pt = [start, ...segments.map(s => s.end)];
    const cubicString = (p0, c1, c2, p3) => `C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p3.x} ${p3.y}`;
    let forward = `M ${start.x} ${start.y}`;
    for (const i of [0, 1, 2]) forward += ' ' + cubicString(pt[i], segments[i].c1, segments[i].c2, pt[i + 1]);
    let backward = `M ${start.x} ${start.y}`;
    for (const i of [5, 4, 3]) backward += ' ' + cubicString(pt[i + 1], segments[i].c2, segments[i].c1, pt[i]);

    const arcPath = d => {
        const el = document.createElementNS(SVG_NS, 'path');
        el.setAttribute('d', d);
        return el;
    };
    const fPath = arcPath(forward);
    const bPath = arcPath(backward);
    const fLen = fPath.getTotalLength();
    const bLen = bPath.getTotalLength();

    const a = { x: 371, y: 157.5 };
    const b = { x: 390, y: 156.5 };
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const nx = -dy / len;
    const ny = dx / len;
    const half = 0.3;

    const sourceUpper = [];
    const sourceLower = [];
    const targetUpper = [];
    const targetLower = [];
    for (let i = 0; i < AMAZON_TIP_SAMPLES; i++) {
        const u = i / (AMAZON_TIP_SAMPLES - 1);
        sourceUpper.push(fPath.getPointAtLength(u * fLen));
        sourceLower.push(bPath.getPointAtLength(u * bLen));
        const tx = lerp(a.x, b.x, u);
        const ty = lerp(a.y, b.y, u);
        targetUpper.push({ x: tx - nx * half, y: ty - ny * half });
        targetLower.push({ x: tx + nx * half, y: ty + ny * half });
    }

    amazonArrowTipMorph = {
        el: path,
        sourceD,
        targetD: pointsToPath(targetUpper.concat(targetLower.slice(0, -1).reverse())),
        sourceUpper,
        sourceLower,
        targetUpper,
        targetLower
    };
}

function updateAmazonArrowTip() {
    if (!amazonArrowTipMorph) return;
    if (amazonMorph < 0.001) {
        amazonArrowTipMorph.el.setAttribute('d', amazonArrowTipMorph.sourceD);
    } else if (amazonMorph > 0.999) {
        amazonArrowTipMorph.el.setAttribute('d', amazonArrowTipMorph.targetD);
    } else {
        const upper = amazonArrowTipMorph.sourceUpper.map((p, i) => ({
            x: lerp(p.x, amazonArrowTipMorph.targetUpper[i].x, amazonMorph),
            y: lerp(p.y, amazonArrowTipMorph.targetUpper[i].y, amazonMorph)
        }));
        const lower = amazonArrowTipMorph.sourceLower.map((p, i) => ({
            x: lerp(p.x, amazonArrowTipMorph.targetLower[i].x, amazonMorph),
            y: lerp(p.y, amazonArrowTipMorph.targetLower[i].y, amazonMorph)
        }));
        amazonArrowTipMorph.el.setAttribute('d', pointsToPath(upper.concat(lower.slice(0, -1).reverse())));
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

function googleSmooth(value) {
    const c = constrain(value, 0, 1);
    return c * c * (3 - 2 * c);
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

    const gShape = document.getElementById('g-shape');
    if (gShape) {
        const sourceD = gShape.getAttribute('d');
        // 1 senza base: la finale alta è il rettangolino interno della G.
        const targetD = 'M58 68 H67 V8 H35.29 V18 H58 Z';
        const tmp = document.createElementNS(SVG_NS, 'path');
        tmp.setAttribute('d', targetD);
        const srcLen = gShape.getTotalLength();
        const tgtLen = tmp.getTotalLength();
        const sourcePoints = [];
        const targetPoints = [];
        for (let i = 0; i < GOOGLE_G_TO_ONE_SAMPLES; i++) {
            const t = i / GOOGLE_G_TO_ONE_SAMPLES;
            sourcePoints.push(gShape.getPointAtLength(t * srcLen));
            targetPoints.push(tmp.getPointAtLength(t * tgtLen));
        }
        googleGmorph = {
            el: gShape,
            sourceD,
            targetD,
            sourcePoints,
            targetPoints
        };
    }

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
    const rawCut = constrain(a / 0.62, 0, 1);
    const cut = rawCut * rawCut * (3 - 2 * rawCut);
    const veinProgress = constrain((a - 0.30) / 0.62, 0, 1);
    const sway = sin(frameCount * 0.035);
    const angle = COLA_LEAF.rotation + sway * 0.6 * a;
    const sx = cut * COLA_LEAF.sx * COLA_LEAF.gain * COLA_LEAF.cover;
    const sy = cut * COLA_LEAF.sy * COLA_LEAF.gain * COLA_LEAF.cover;
    const ax = COLA_LEAF.anchor[0].toFixed(3);
    const ay = COLA_LEAF.anchor[1].toFixed(3);
    const leafTransform = `translate(${ax} ${ay}) rotate(${angle.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(0 -62)`;

    colaCut.setAttribute('d', colaHolePath(sx, sy, angle));
    colaLeaf.setAttribute('opacity', cut.toFixed(3));
    colaLeaf.setAttribute('transform', leafTransform);

    if (colaLeafVeins) {
        colaLeafVeins.setAttribute('opacity', veinProgress > 0.005 ? '1' : '0');
    }
    colaVeins.forEach((vein) => {
        const p = constrain((veinProgress - vein.from) / (vein.to - vein.from), 0, 1);
        vein.el.setAttribute('stroke-dasharray', vein.length.toFixed(2));
        vein.el.setAttribute('stroke-dashoffset', (vein.length * (1 - p)).toFixed(2));
        vein.el.setAttribute('opacity', p > 0.01 ? '1' : '0');
    });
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
    const upper = nikeMorph.sourceUpper.map((source, i) => ({
        x: lerp(source.x, nikeMorph.targetUpper[i].x, p),
        y: lerp(source.y, nikeMorph.targetUpper[i].y, p)
    }));
    const lower = nikeMorph.sourceLower.map((source, i) => ({
        x: lerp(source.x, nikeMorph.targetLower[i].x, p),
        y: lerp(source.y, nikeMorph.targetLower[i].y, p)
    }));
    const points = upper.concat(lower.slice(0, -1).reverse());
    nikeMorph.el.setAttribute('d', pointsToPath(points));
}

function animateAmazon() {
    if (amazonLetters.length === 0 && amazonSmile.length === 0) return;
    amazonMorph = lerp(amazonMorph, hoverState.amazon ? 1 : 0, 0.08);
    updateAmazonConnector();
    updateAmazonArrowTip();
    if (amazonRiver && amazonRiver.el) {
        const scale = 1 + AMAZON_RIVER_ENLARGE * amazonMorph;
        const { cx, cy } = amazonRiver;
        amazonRiver.el.setAttribute('transform', `translate(${cx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})`);
    }
}

function animateGoogle() {
    if (googleLetters.length === 0) return;
    activation.google = lerp(activation.google, hoverState.google ? 1 : 0, 0.08);
    const a = activation.google;

    if (googleGmorph) {
        if (a < 0.001) {
            googleGmorph.el.setAttribute('d', googleGmorph.sourceD);
        } else if (a > 0.999) {
            googleGmorph.el.setAttribute('d', googleGmorph.targetD);
        } else {
            const p = googleSmooth(a);
            const pts = googleGmorph.sourcePoints.map((src, i) => ({
                x: lerp(src.x, googleGmorph.targetPoints[i].x, p),
                y: lerp(src.y, googleGmorph.targetPoints[i].y, p)
            }));
            googleGmorph.el.setAttribute('d', pointsToPath(pts));
        }
    }

    googleLetters.forEach((letter, index) => {
        if (index <= 2) {
            letter.style.opacity = '1';
            letter.style.transform = 'translate(0px, 0px)';
            return;
        }
        const fadeOut = constrain((a - 0.1) / 0.75, 0, 1);
        const shift = constrain((a - 0.1) / 0.9, 0, 1) * 292;
        letter.style.opacity = String(1 - fadeOut);
        letter.style.transform = `translate(${shift.toFixed(2)}px, 0)`;
    });

    if (googleGoogol) googleGoogol.style.opacity = String(constrain((a - 0.08) / 0.35, 0, 1));
    const tailColors = ['#34A853', '#4285F4', '#EA4335', '#FBBC05'];
    googleTail.forEach((glyph, index) => {
        const local = constrain(a * 1.4 - index * 0.01 - 0.08, 0, 1);
        const norm = constrain(index / 10, 0, 1);
        const blur = Math.pow(norm, 1.3) * 3.2;
        const baseOpacity = 1 - norm * 0.8;
        glyph.style.opacity = String(local * baseOpacity);
        glyph.style.fill = tailColors[index % tailColors.length];
        glyph.style.filter = blur > 0.01 ? `blur(${blur.toFixed(2)}px)` : 'none';
    });
}
