'use strict';

const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
const isMobile = window.innerWidth <= 1024;

/* ═══════════════════════════════════════
   CURSOR
═══════════════════════════════════════ */
const cur = document.getElementById('cur'), cur2 = document.getElementById('cur2');
let mx = 0, my = 0;

if (!isMobile) {
    document.addEventListener('mousemove', e => {
        mx = e.clientX; my = e.clientY;
        cur.style.left = mx + 'px'; cur.style.top = my + 'px';
    });
    (function tk() { cur2.style.left = mx + 'px'; cur2.style.top = my + 'px'; requestAnimationFrame(tk); })();
    document.querySelectorAll('button,a').forEach(el => {
        el.addEventListener('mouseenter', () => document.body.classList.add('hover'));
        el.addEventListener('mouseleave', () => document.body.classList.remove('hover'));
    });
}

/* ═══════════════════════════════════════
   THREE.JS SCENE
═══════════════════════════════════════ */
const W = window.innerWidth, H = window.innerHeight;
const canvas = document.getElementById('three-canvas');

const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
});

renderer.setSize(W, H);

renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;

const scene = new THREE.Scene();

// Camera
const camera = new THREE.PerspectiveCamera(45, W / H, .01, 100);
camera.position.set(0, 0, 4.5);
camera.lookAt(0, 0, 0);

// Fog
scene.fog = new THREE.FogExp2(0x060E06, .18);

// ── LIGHTING ──
// Ambient
const ambient = new THREE.AmbientLight(0x1a3018, .8);
scene.add(ambient);

// Key light — warm top front
const key = new THREE.DirectionalLight(0xF5EDD8, 2.2);
key.position.set(1.5, 3, 2);

key.castShadow = true;
key.shadow.mapSize.width = 2048;
key.shadow.mapSize.height = 2048;
scene.add(key);

// Fill — cool green side
const fill = new THREE.DirectionalLight(0x3A7A38, .9);
fill.position.set(-2, 1, -1);
scene.add(fill);

// Rim — strong back
const rim = new THREE.DirectionalLight(0x8AD888, 1.4);
rim.position.set(-1, 2, -3);
scene.add(rim);

// Ground bounce
const ground = new THREE.DirectionalLight(0x2A5228, .5);
ground.position.set(0, -3, 0);
scene.add(ground);

// Point light for dramatic glow
const glow = new THREE.PointLight(0x5A9B58, 1.5, 6);
glow.position.set(0, 0, 1);
scene.add(glow);

// ── ENVIRONMENT / FLOOR ──
// Subtle reflective floor plane
const floorGeo = new THREE.PlaneGeometry(20, 20);
const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0A1409,
    roughness: .85,
    metalness: .1,
    transparent: true,
    opacity: .6
});
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -1.65;
floor.receiveShadow = true;
scene.add(floor);

// Floor shadow disc
const shadowGeo = new THREE.CircleGeometry(1, 64);
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .5 });
const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
shadowDisc.rotation.x = -Math.PI / 2;
shadowDisc.position.y = -1.63;
scene.add(shadowDisc);

// ── PARTICLES ──
const PCOUNT = isMobile ? 120 : 350;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(PCOUNT * 3);
const pVel = new Float32Array(PCOUNT * 3);
const pSizes = new Float32Array(PCOUNT);
for (let i = 0; i < PCOUNT; i++) {
    pPos[i * 3] = (Math.random() - .5) * 12;
    pPos[i * 3 + 1] = (Math.random() - .5) * 10;
    pPos[i * 3 + 2] = (Math.random() - .5) * 8;
    pVel[i * 3] = (Math.random() - .5) * .005;
    pVel[i * 3 + 1] = Math.random() * .008 + .002;
    pVel[i * 3 + 2] = (Math.random() - .5) * .003;
    pSizes[i] = Math.random() * 3 + .5;
}
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('size', new THREE.BufferAttribute(pSizes, 1));
const pMat = new THREE.PointsMaterial({
    color: 0x5A9B58, size: .025, transparent: true, opacity: .45,
    sizeAttenuation: true, depthWrite: false
});
const particles = new THREE.Points(pGeo, pMat);
scene.add(particles);

// ── BOTTLE GROUP ──
const bottleGroup = new THREE.Group();
scene.add(bottleGroup);

// Bottle state
let bottleLoaded = false;
let bottleMesh = null;

// Load progress
let loadPct = 0;
const ldFill = document.getElementById('ld-fill');
const ldT = document.getElementById('ld-t');
const loader_el = document.getElementById('loader');

function setLoad(p, t) {
    loadPct = p;
    ldFill.style.width = (p * 100) + '%';
    if (t) ldT.textContent = t;
}

// ── LOAD GLB ──
const gltfLoader = new THREE.GLTFLoader();

// We will load the original GLB file to perfectly preserve materials.
const bottleURL = 'Ripenol_Bottle_1.glb';

setLoad(0.05, 'Initializing…');

gltfLoader.load(
    bottleURL,
    (gltf) => {
        setLoad(1, 'Ready.');
        bottleMesh = gltf.scene;

        // Center and scale the model
        const box = new THREE.Box3().setFromObject(bottleMesh);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = 2.8 / maxDim;

        bottleMesh.position.sub(center);
        bottleMesh.scale.setScalar(scale);

        // Keep the material exactly from the GLB, just boost environmental intensity
        bottleMesh.traverse(child => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;

                if (child.material) {
                    const m = child.material;
                    if (Array.isArray(m)) {
                        m.forEach(mat => {
                            if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
                                mat.envMapIntensity = 1.2;
                            }
                        });
                    } else {
                        if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
                            m.envMapIntensity = 1.2;
                        }
                    }
                }
            }
        });

        bottleGroup.add(bottleMesh);
        bottleLoaded = true;
        startExperience();
    },
    (xhr) => {
        const p = xhr.loaded / xhr.total;
        setLoad(.05 + p * .9, 'Loading 3D Model… ' + (Math.round(p * 100)) + '%');
    },
    (err) => {
        console.warn('GLB load error, using fallback:', err);
        // Fallback: beautiful procedural bottle
        createFallbackBottle();
        startExperience();
    }
);

function enhanceMat(mat) {
    if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
        mat.envMapIntensity = 1.2;
    }
    // Give label areas a slight emissive
    if (mat.name && mat.name.toLowerCase().includes('label')) {
        mat.emissive = new THREE.Color(0.05, 0.05, 0.05);
    }
}

function createFallbackBottle() {
    // Gorgeous procedural bottle as fallback
    const grp = new THREE.Group();

    // Body
    const bodyGeo = new THREE.CylinderGeometry(.38, .42, 2.4, 64, 1, false);
    const bodyMat = new THREE.MeshPhysicalMaterial({
        color: 0xE8E3D8, roughness: .05, metalness: .1,
        transmission: .88, thickness: .8, ior: 1.45,
        transparent: true, opacity: .92,
        envMapIntensity: 1.5
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    grp.add(body);

    // Shoulder
    const shoulderGeo = new THREE.SphereGeometry(.42, .64, 32, 0, Math.PI * 2, 0, Math.PI * .35);
    const shoulder = new THREE.Mesh(shoulderGeo, bodyMat);
    shoulder.position.y = 1.2;
    grp.add(shoulder);

    // Neck
    const neckGeo = new THREE.CylinderGeometry(.18, .36, .4, 32);
    const neck = new THREE.Mesh(neckGeo, bodyMat);
    neck.position.y = 1.55;
    grp.add(neck);

    // Cap
    const capGeo = new THREE.CylinderGeometry(.2, .2, .2, 32);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x2A5228, roughness: .3, metalness: .4 });
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = 1.85;
    grp.add(cap);

    // Label
    const labelGeo = new THREE.CylinderGeometry(.39, .39, .9, 64, 1, true);
    const labelMat = new THREE.MeshStandardMaterial({
        color: 0xF0EBE0, roughness: .7, metalness: .05,
        transparent: true, opacity: .95, side: THREE.FrontSide
    });
    const label = new THREE.Mesh(labelGeo, labelMat);
    label.position.y = -.1;
    grp.add(label);

    bottleMesh = grp;
    const scale = 1.1;
    bottleMesh.scale.setScalar(scale);
    bottleGroup.add(bottleMesh);
    bottleLoaded = true;
}

/* ═══════════════════════════════════════
   SCENE / SCROLL SYSTEM
═══════════════════════════════════════ */
// Scene breakpoints (scroll %)
// 0-25%   : Hero — camera approaches bottle from far
// 25-40%  : Bottle lifts, stats appear
// 40-55%  : Purity panel
// 55-70%  : Yield panel  
// 70-82%  : Supply panel
// 82-92%  : Final showcase — bottle spins
// 92-100% : CTA

const panels = {
    hero: document.getElementById('p-hero'),
    lift: document.getElementById('p-lift-stats'),
    purity: document.getElementById('p-purity'),
    yield: document.getElementById('p-yield'),
    supply: document.getElementById('p-supply'),
    showcase: document.getElementById('p-showcase'),
    cta: document.getElementById('p-cta'),
};
const nav_el = document.getElementById('nav');

// Camera keyframes: {t, pos, target, fov}
const CAM_KF = [
    { t: 0, pos: new THREE.Vector3(0, 0, 8), look: new THREE.Vector3(0, 0, 0), fov: 35 },  // far — full bottle tiny
    { t: .12, pos: new THREE.Vector3(0, .1, 5.5), look: new THREE.Vector3(0, .1, 0), fov: 38 }, // mid approach
    { t: .22, pos: new THREE.Vector3(0, .3, 3.2), look: new THREE.Vector3(0, .1, 0), fov: 42 }, // close — bottle HUGE

    // Lift Stats
    { t: .34, pos: new THREE.Vector3(0, -.6, 3.0), look: new THREE.Vector3(0, .3, 0), fov: 44 }, // arrive
    { t: .40, pos: new THREE.Vector3(0, -.6, 3.0), look: new THREE.Vector3(0, .3, 0), fov: 44 }, // depart

    // Purity
    { t: .49, pos: new THREE.Vector3(-.8, .2, 3.4), look: new THREE.Vector3(0, .1, 0), fov: 42 }, // arrive
    { t: .55, pos: new THREE.Vector3(-.8, .2, 3.4), look: new THREE.Vector3(0, .1, 0), fov: 42 }, // depart

    // Yield
    { t: .64, pos: new THREE.Vector3(.8, -.1, 3.2), look: new THREE.Vector3(0, .05, 0), fov: 42 }, // arrive
    { t: .70, pos: new THREE.Vector3(.8, -.1, 3.2), look: new THREE.Vector3(0, .05, 0), fov: 42 }, // depart

    // Supply
    { t: .77, pos: new THREE.Vector3(0, .1, 3.5), look: new THREE.Vector3(0, .1, 0), fov: 40 }, // arrive
    { t: .82, pos: new THREE.Vector3(0, .1, 3.5), look: new THREE.Vector3(0, .1, 0), fov: 40 }, // depart

    // Showcase
    { t: .85, pos: new THREE.Vector3(0, .3, 3.0), look: new THREE.Vector3(0, .1, 0), fov: 38 }, // arrive
    { t: .89, pos: new THREE.Vector3(0, .3, 3.0), look: new THREE.Vector3(0, .1, 0), fov: 38 }, // depart

    // CTA
    { t: 1, pos: new THREE.Vector3(0, 0, 8), look: new THREE.Vector3(0, 0, 0), fov: 35 }, // CTA — bottle is small and centered in background
];

// Apply mobile-specific camera modifications
if (isMobile) {
    CAM_KF.forEach(kf => {
        kf.pos.z *= 1.25;      // pull camera back slightly
        kf.pos.x *= 0.40;      // reduce X offset by 60% to keep bottle strictly centered
        kf.fov += 4;           // slightly wider view for tall screens
    });
}

// Bottle keyframes: {t, posY, rotY, rotX, scale}
const BTL_KF = [
    { t: 0, posY: 0.85, rotY: 1.4, rotX: 0, sc: 1 },
    { t: .12, posY: 0.85, rotY: 1.8, rotX: 0, sc: 1 },
    { t: .22, posY: 0.85, rotY: 2.1, rotX: 0, sc: 1 },

    // Lift Stats
    { t: .34, posY: 2.5, rotY: 1.2, rotX: .05, sc: 1.05 }, // arrive
    { t: .40, posY: 2.5, rotY: 1.2, rotX: .05, sc: 1.05 }, // depart

    // Purity
    { t: .49, posY: -.1, rotY: 2.0, rotX: 0, sc: 1 },    // arrive
    { t: .55, posY: -.1, rotY: 2.0, rotX: 0, sc: 1 },    // depart

    // Yield
    { t: .64, posY: -.1, rotY: 3.5, rotX: 0, sc: 1 },    // arrive
    { t: .70, posY: -.1, rotY: 3.5, rotX: 0, sc: 1 },    // depart

    // Supply
    { t: .77, posY: 0, rotY: Math.PI * 2, rotX: 0, sc: 1 },    // arrive
    { t: .82, posY: 0, rotY: Math.PI * 2, rotX: 0, sc: 1 },    // depart

    // Showcase
    { t: .85, posY: 0, rotY: Math.PI * 2.5, rotX: 0, sc: 1.08 }, // arrive
    { t: .89, posY: 0, rotY: Math.PI * 2.5, rotX: 0, sc: 1.08 }, // depart

    // CTA
    { t: 1, posY: 0.85, rotY: Math.PI * 6.5, rotX: 0, sc: 1 },    // CTA - pushes bottle far back while spinning 4 times, height matched to hero
];

// Glow intensity per scene
const GLOW_KF = [
    { t: 0, i: .8 },
    { t: .22, i: 2.0 },

    { t: .34, i: 3.0 }, { t: .40, i: 3.0 }, // Lift
    { t: .49, i: 1.2 }, { t: .55, i: 1.2 }, // Purity
    { t: .64, i: 1.0 }, { t: .70, i: 1.0 }, // Yield
    { t: .77, i: 1.2 }, { t: .82, i: 1.2 }, // Supply
    { t: .85, i: 2.5 }, { t: .89, i: 2.5 }, // Showcase

    { t: 1, i: .8 }
];

function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(e0, e1, x) { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
function easeInOut(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

function interpKF(kfs, t, key, isVec3 = false) {
    let i = 0;
    for (let k = 0; k < kfs.length - 1; k++) {
        if (t >= kfs[k].t && t <= kfs[k + 1].t) { i = k; break; }
    }
    const a = kfs[i], b = kfs[Math.min(i + 1, kfs.length - 1)];
    if (a.t === b.t) return isVec3 ? a[key].clone() : a[key];
    const p = easeInOut((t - a.t) / (b.t - a.t));
    if (isVec3) {
        return new THREE.Vector3().lerpVectors(a[key], b[key], p);
    }
    return lerp(a[key], b[key], p);
}

/* ═══════════════════════════════════════
   MAIN LOOP STATE
═══════════════════════════════════════ */
let scrollT = 0;      // 0..1 global scroll progress
let time = 0;         // elapsed time
let started = false;

// Idle Timer
let idleTimer = 0;
const idlePopup = document.getElementById('idle-popup');

// Bottle auto-rotation delta (on top of scroll keyframe)
let ctaSpinPhase = 0;
let ctaSpinSpeed = 1.0;

function getScrollT() {
    const maxScroll = document.body.scrollHeight - window.innerHeight;
    return maxScroll > 0 ? Math.min(window.scrollY / maxScroll, 1) : 0;
}

window.addEventListener('wheel', (e) => {
    if (scrollT >= 0.99 && e.deltaY > 0) {
        ctaSpinSpeed += Math.min(e.deltaY * 0.005, 0.5); // Spin gets faster when overscrolling
    }
});

window.addEventListener('scroll', () => {
    scrollT = getScrollT();
    document.getElementById('prog').style.width = (scrollT * 100) + '%';
    updatePanels();

    // Reset idle timer if user scrolls
    idleTimer = 0;
    if (idlePopup) idlePopup.classList.remove('show');

    // On mobile: fade out the scroll hint as soon as user starts scrolling
    if (isMobile) {
        const heroScroll = document.querySelector('.hero-scroll');
        if (heroScroll) {
            // Start fading at 40px, fully gone by 160px
            const fadeStart = 40;
            const fadeEnd = 160;
            const sy = window.scrollY;
            const alpha = 1 - Math.max(0, Math.min(1, (sy - fadeStart) / (fadeEnd - fadeStart)));
            heroScroll.style.opacity = alpha;
            heroScroll.style.pointerEvents = alpha < 0.05 ? 'none' : 'auto';
        }
    }
});

// Cache heavy DOM elements to prevent thrashing during hot loop
const elLs0 = document.getElementById('ls0');
const elLs1 = document.getElementById('ls1');
const elLs2 = document.getElementById('ls2');
const elBarGen = document.getElementById('bar-gen');
const elBarRip = document.getElementById('bar-rip');

function updatePanels() {
    const t = scrollT;

    // Use identical timeline values for mobile & desktop to prevent skipping and dead zones
    const TH = {
        heroEnd: 0.18,
        liftStart: 0.28, liftEnd: 0.48,
        purityStart: 0.46, purityEnd: 0.62,
        yieldStart: 0.62, yieldEnd: 0.74,
        supplyStart: 0.74, supplyEnd: 0.82,
        showcaseStart: 0.82, showcaseEnd: 0.89,
        ctaStart: 0.89, ctaEnd: 0.95,
        navShow: 0.4, navDim: 0.5
    };

    // Hero
    panels.hero.classList.toggle('show', t < TH.heroEnd);

    // Lift stats
    const liftVis = t >= TH.liftStart && t < TH.liftEnd;
    panels.lift.classList.toggle('show', liftVis);
    if (liftVis) {
        const lp = smoothstep(TH.liftStart, TH.liftStart + (TH.liftEnd - TH.liftStart) * 0.5, t);
        const els = [elLs0, elLs1, elLs2];
        els.forEach((el, i) => {
            if (!el) return;
            const delay = i * .12;
            const p = Math.max(0, Math.min(1, (lp - delay) / .5));
            el.style.opacity = p;
            el.style.transform = `translateY(${(1 - p) * 24}px)`;
            if (p > .05) el.classList.add('show2');
        });
    } else {
        [elLs0, elLs1, elLs2].forEach(el => {
            if (el) el.classList.remove('show2');
        });
    }

    // Purity
    panels.purity.classList.toggle('show', t >= TH.purityStart && t < TH.purityEnd);

    // Yield
    panels.yield.classList.toggle('show', t >= TH.yieldStart && t < TH.yieldEnd);
    
    let yieldInView = false;
    if (window.innerWidth <= 768) {
        const rect = panels.yield.getBoundingClientRect();
        yieldInView = (rect.top < window.innerHeight * 0.75 && rect.bottom > 0);
    } else {
        yieldInView = (t >= TH.yieldStart && t < TH.yieldEnd);
    }
    
    if (yieldInView) {
        if (elBarGen && elBarGen.style.width !== '26%') {
            setTimeout(() => {
                if (elBarGen) elBarGen.style.width = '26%';
                if (elBarRip) elBarRip.style.width = '100%';
            }, 300);
        }
    } else {
        if (elBarGen) elBarGen.style.width = '0%';
        if (elBarRip) elBarRip.style.width = '0%';
    }

    // Supply
    panels.supply.classList.toggle('show', t >= TH.supplyStart && t < TH.supplyEnd);

    // Showcase
    panels.showcase.classList.toggle('show', t >= TH.showcaseStart && t < TH.showcaseEnd);

    // CTA
    const ctaOp = smoothstep(TH.ctaStart, TH.ctaEnd, t);
    const clampedCtaOp = t >= TH.ctaEnd ? 1 : ctaOp;
    panels.cta.style.opacity = clampedCtaOp;
    panels.cta.style.pointerEvents = clampedCtaOp > 0.5 ? 'all' : 'none';
    panels.cta.style.visibility = clampedCtaOp > 0 ? 'visible' : 'hidden';

    // Nav
    const navShowT = isMobile ? 0.001 : TH.navShow;
    nav_el.classList.toggle('show', t >= navShowT);
    nav_el.classList.toggle('dim', t >= TH.navDim);
}

/* ═══════════════════════════════════════
   ANIMATE
═══════════════════════════════════════ */
function animate() {
    requestAnimationFrame(animate);
    if (!started) return;

    time += .016;
    const t = scrollT;

    // Idle timer logic
    if (t < 0.02) {
        idleTimer += 0.016;
        if (idleTimer > 10.0 && idlePopup) {
            idlePopup.classList.add('show');
        }
    }

    // Camera interpolation
    const camPos = interpKF(CAM_KF, t, 'pos', true);
    const camLook = interpKF(CAM_KF, t, 'look', true);
    const camFov = interpKF(CAM_KF, t, 'fov');

    // Smooth camera — identical slower lerp for mobile for an expensive, heavy, cinematic feel
    const camLerpSpeed = isMobile ? .08 : .06;
    const fovLerpSpeed = isMobile ? .08 : .05;
    camera.position.lerp(camPos, camLerpSpeed);
    camera.lookAt(camLook);
    camera.fov += (camFov - camera.fov) * fovLerpSpeed;
    camera.updateProjectionMatrix();

    // Bottle
    if (bottleLoaded && bottleMesh) {
        const bPosY = interpKF(BTL_KF, t, 'posY');
        const bRotY = interpKF(BTL_KF, t, 'rotY');
        const bRotX = interpKF(BTL_KF, t, 'rotX');
        const bSc = interpKF(BTL_KF, t, 'sc');

        // Float oscillation
        const floatY = Math.sin(time * .6) * .04;
        const floatTilt = Math.sin(time * .4) * .008;

        let finalRotY = bRotY;
        if (t > .89) {
            const ctaProg = (t - .89) / 0.11; // 0 to 1
            const baseSpeed = 0.5 + ctaProg * 1.5; // Base spin speed increases from 0.5 to 2.0
            const currentSpeed = Math.max(baseSpeed, ctaSpinSpeed);

            ctaSpinPhase += 0.016 * currentSpeed;
            finalRotY += ctaSpinPhase;

            // Soft decay for the overscroll speed so it doesn't stay hyper-fast forever
            if (ctaSpinSpeed > baseSpeed) {
                ctaSpinSpeed += (baseSpeed - ctaSpinSpeed) * 0.02;
            }
        } else {
            ctaSpinPhase = 0;
            ctaSpinSpeed = 1.0;
        }

        const btlPosLerp = isMobile ? .07 : .05;
        const btlRotLerp = isMobile ? .06 : .04;
        const btlScLerp = isMobile ? .07 : .05;
        bottleGroup.position.y += (bPosY + floatY - bottleGroup.position.y) * btlPosLerp;
        bottleGroup.rotation.y += (finalRotY - bottleGroup.rotation.y) * btlRotLerp;
        bottleGroup.rotation.x += (bRotX + floatTilt - bottleGroup.rotation.x) * btlPosLerp;

        const targetSc = bSc;
        bottleGroup.scale.x += (targetSc - bottleGroup.scale.x) * btlScLerp;
        bottleGroup.scale.y = bottleGroup.scale.x;
        bottleGroup.scale.z = bottleGroup.scale.x;

        // Shadow disc follows
        shadowDisc.scale.x = lerp(1, .3, Math.max(0, Math.min(1, bottleGroup.position.y * .4)));
        shadowDisc.scale.z = shadowDisc.scale.x;
        shadowDisc.material.opacity = lerp(.5, .05, Math.max(0, Math.min(1, bottleGroup.position.y * .35)));
    }

    // Glow pulse
    const glowBase = interpKF(GLOW_KF, t, 'i');
    glow.intensity = glowBase + Math.sin(time * 1.2) * .3;
    glow.position.x = Math.sin(time * .3) * .5;
    glow.position.y = bottleGroup.position.y + .5;

    // Key light subtle movement
    key.position.x = 1.5 + Math.sin(time * .2) * .3;
    key.position.z = 2 + Math.cos(time * .15) * .4;

    // Particles
    const ppa = pGeo.attributes.position.array;
    for (let i = 0; i < PCOUNT; i++) {
        ppa[i * 3] += pVel[i * 3];
        ppa[i * 3 + 1] += pVel[i * 3 + 1];
        ppa[i * 3 + 2] += pVel[i * 3 + 2];
        // Reset
        if (ppa[i * 3 + 1] > 6) { ppa[i * 3 + 1] = -5; ppa[i * 3] = (Math.random() - .5) * 12; ppa[i * 3 + 2] = (Math.random() - .5) * 8; }
        if (Math.abs(ppa[i * 3]) > 7) { ppa[i * 3] *= -.95; }
    }
    pGeo.attributes.position.needsUpdate = true;

    // Particles color shift
    const hue = .35 + Math.sin(time * .1) * .03;
    pMat.color.setHSL(hue, .5, .45);

    // Background color shift with scene
    const bgR = lerp(.024, .012, smoothstep(.4, .9, t));
    const bgG = lerp(.055, .04, smoothstep(.4, .9, t));
    renderer.setClearColor(new THREE.Color(bgR, bgG, bgR * .5), 1);

    // OPTIMIZATION: If the user is at the very bottom (CTA region t > 0.98), the bottle is pushed far back
    // and blurred by the CTA blur filter. On mobile, we can simply stop rendering entirely to save battery.
    if (isMobile && t >= 0.96) {
        // Skip rendering the scene if hidden behind the massive blur panel
        return;
    }

    renderer.render(scene, camera);
}

/* ═══════════════════════════════════════
   START
═══════════════════════════════════════ */
function startExperience() {
    // Initial panel state
    panels.hero.classList.add('show');

    setTimeout(() => {
        loader_el.classList.add('fade');
        setTimeout(() => { loader_el.style.display = 'none'; }, 900);
        started = true;
    }, 600);
}

// Resize
window.addEventListener('resize', () => {
    const W = window.innerWidth, H = window.innerHeight;
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    renderer.setSize(W, H);
});

// Start render loop immediately
animate();

/* ═══════════════════════════════════════
   NAV LINK SCROLL
═══════════════════════════════════════ */
document.querySelectorAll('[data-scroll]').forEach(link => {
    link.addEventListener('click', e => {
        e.preventDefault();
        
        const targetT = parseFloat(link.getAttribute('data-scroll'));
        
        // On mobile, the vertical stacking breaks the 3D scroll percentage sync.
        // We use physical scroll-into-view to drop safely onto the exact panel.
        if (isMobile) {
            // Map the data-scroll values back to physical panels
            let panelId = null;
            if (targetT === 0) panelId = 'p-hero';
            else if (targetT === 0.54) panelId = 'p-purity';
            else if (targetT === 0.62) panelId = 'p-yield';
            else if (targetT === 0.74) panelId = 'p-supply';
            else if (targetT === 0.82) panelId = 'p-showcase'; // Product
            else if (targetT === 1) panelId = 'p-cta';
            
            if (panelId) {
                const el = document.getElementById(panelId);
                if (el) {
                    const topPos = el.getBoundingClientRect().top + window.scrollY;
                    window.scrollTo({ top: topPos, behavior: 'smooth' });
                    return;
                }
            }
        }
        
        // Desktop fallback (standard percentage based)
        const maxScroll = document.body.scrollHeight - window.innerHeight;
        const targetY = targetT * maxScroll;
        window.scrollTo({ top: targetY, behavior: 'smooth' });
    });
});

// Highlight active nav link based on scroll position
const navLinks = document.querySelectorAll('.nav-link');
const sectionRanges = [
    { min: 0, max: 0.23 },     // Home
    { min: 0.24, max: 0.42 },  // Purity
    { min: 0.43, max: 0.71 },  // Yield
    { min: 0.72, max: 0.81 },  // Supply
    { min: 0.82, max: 0.94 },  // Product
    { min: 0.95, max: 1.0 }    // Export
];

window.addEventListener('scroll', () => {
    const t = getScrollT();
    navLinks.forEach((link, i) => {
        if (sectionRanges[i]) {
            link.classList.toggle('active', t >= sectionRanges[i].min && t <= sectionRanges[i].max);
        }
    });
});

/* ═══════════════════════════════════════
   MOBILE NAV LOGIC
═══════════════════════════════════════ */
const menuBtn = document.getElementById('menu-btn');
const mobileNavOverlay = document.getElementById('mobile-nav-overlay');
const mobileNavDrawer = document.getElementById('mobile-nav-drawer');
const drawerClose = document.getElementById('drawer-close');

function closeMobileNav() {
    if (mobileNavDrawer) mobileNavDrawer.classList.remove('show');
    if (mobileNavOverlay) mobileNavOverlay.classList.remove('show');
}

if (menuBtn) {
    menuBtn.addEventListener('click', () => {
        mobileNavDrawer.classList.add('show');
        mobileNavOverlay.classList.add('show');
    });
}

if (drawerClose) drawerClose.addEventListener('click', closeMobileNav);
if (mobileNavOverlay) mobileNavOverlay.addEventListener('click', closeMobileNav);

document.querySelectorAll('.drawer-link').forEach(link => {
    link.addEventListener('click', e => {
        e.preventDefault();
        closeMobileNav();
        const targetT = parseFloat(link.getAttribute('data-scroll'));
        
        let panelId = null;
        if (targetT === 0) panelId = 'p-hero';
        else if (targetT === 0.54) panelId = 'p-purity';
        else if (targetT === 0.62) panelId = 'p-yield';
        else if (targetT === 0.74) panelId = 'p-supply';
        else if (targetT === 0.82) panelId = 'p-showcase';
        else if (targetT === 1) panelId = 'p-cta';
        
        if (panelId) {
            const el = document.getElementById(panelId);
            if (el) {
                const topPos = el.getBoundingClientRect().top + window.scrollY;
                window.scrollTo({ top: topPos, behavior: 'smooth' });
                return;
            }
        }
        
        const maxScroll = document.body.scrollHeight - window.innerHeight;
        const targetY = targetT * maxScroll;
        window.scrollTo({ top: targetY, behavior: 'smooth' });
    });
});

/* ═══════════════════════════════════════
   CONTACT SECTION INTERACTIONS
═══════════════════════════════════════ */

// ── Phone tap-to-copy ──
function ctcCopyPhone() {
    const btn = document.getElementById('ctc-copy-btn');
    const lbl = document.getElementById('ctc-copy-label');
    if (!btn || !lbl) return;
    navigator.clipboard.writeText('+96896687703').then(() => {
        lbl.textContent = 'Copied!';
        btn.classList.add('copied');
        setTimeout(() => { lbl.textContent = 'Copy Number'; btn.classList.remove('copied'); }, 2000);
    }).catch(() => {
        lbl.textContent = 'Copied!';
        setTimeout(() => { lbl.textContent = 'Copy Number'; }, 1500);
    });
}

// ── Form submit → success state ──
function ctcSubmit() {
    const form = document.getElementById('ctc-ffoot').closest('.ctc-form-wrap');
    const rows = form.querySelectorAll('.ctc-frow');
    const ffoot = document.getElementById('ctc-ffoot');
    const success = document.getElementById('ctc-success');
    let valid = true;
    form.querySelectorAll('.ctc-inp[required]').forEach(inp => {
        if (!inp.value.trim()) {
            inp.style.borderColor = 'rgba(180,60,60,.55)';
            inp.style.boxShadow = '0 0 0 2px rgba(180,60,60,.08)';
            valid = false;
            setTimeout(() => { inp.style.borderColor = ''; inp.style.boxShadow = ''; }, 2000);
        }
    });
    if (!valid) return;
    rows.forEach(r => { r.style.transition = 'opacity .4s'; r.style.opacity = '0'; });
    ffoot.style.transition = 'opacity .4s'; ffoot.style.opacity = '0';
    setTimeout(() => {
        rows.forEach(r => r.style.display = 'none');
        ffoot.style.display = 'none';
        success.style.display = 'flex';
    }, 420);
}

// ── Register new elements with custom cursor hover ──
document.querySelectorAll('.ctc-copy-btn, .ctc-submit-btn, .ctc-map-tap, .ctc-map-link, .ctc-btns .bp').forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('hover'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('hover'));
});
