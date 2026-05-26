const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

/* =========================
   CANVAS SIZE
========================= */

let width = canvas.width = window.innerWidth;
let height = canvas.height = window.innerHeight;

window.addEventListener('resize', () => {

    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
});

/* =========================
   DEVICE DETECTION
========================= */

const isMobile =
    /Android|iPhone|iPad|iPod|Opera Mini|IEMobile/i.test(navigator.userAgent)
    || window.innerWidth <= 900;

/* =========================
   MOBILE MODES
========================= */

let mobileMode = 'spawn';

const mobileUI = document.getElementById('mobileUI');
const zoomBox = document.getElementById('zoomBox');
const mobileZoom = document.getElementById('mobileZoom');

if (isMobile) {

    mobileUI.classList.remove('hidden');

} else {

    mobileUI.classList.add('hidden');
}

document.querySelectorAll('.mobile-mode').forEach(btn => {

    btn.addEventListener('click', () => {

        document
            .querySelectorAll('.mobile-mode')
            .forEach(b => b.classList.remove('active'));

        btn.classList.add('active');

        mobileMode = btn.dataset.mode;

        if (mobileMode === 'zoom') {

            zoomBox.classList.remove('hidden');

        } else {

            zoomBox.classList.add('hidden');
        }
    });
});

mobileZoom?.addEventListener('input', (e) => {

    zoom = parseFloat(e.target.value);
});

/* =========================
   PHYSICS
========================= */

const G = 0.15;
const SOFTENING = 15;

let tool = 'star';
let isPaused = false;
let timeWarp = 1.0;

let totalTicks = 0;

/* =========================
   CAMERA
========================= */

let camera = {
    x: width / 2,
    y: height / 2
};

let zoom = 1.0;

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 5.0;

let isPanning = false;

let startPan = {
    x: 0,
    y: 0
};

/* =========================
   SIMULATION ARRAYS
========================= */

const bodies = [];
const particles = [];

/* =========================
   DRAGGING
========================= */

let isDragging = false;

let dragStart = {
    x: 0,
    y: 0
};

let dragCurrent = {
    x: 0,
    y: 0
};

/* =========================
   RANDOM NAMES
========================= */

const randomNames = [

    'Сириус',
    'Вега',
    'Арктур',
    'Альтаир',
    'Капелла',
    'Процион',
    'Бетельгейзе',
    'Ригель',
    'Поллукс',
    'Фомальгаут',
    'Денеб',
    'Мимоза',
    'Гамма',
    'Эпсилон',
    'Зета',
    'Тау Кита',
    'Эта Карины',
    'Проксима Центавра'
];

/* =========================
   UI FUNCTIONS
========================= */

function togglePanel() {

    const panel =
        document.getElementById('settingsContent');

    panel.style.display =
        panel.style.display === 'none'
        ? 'block'
        : 'none';
}

function changeTimeWarp(val) {

    timeWarp = parseFloat(val);

    document.getElementById('warp-val')
        .innerText = timeWarp.toFixed(1);
}

/* =========================
   TOOL SETTINGS
========================= */

function setTool(selectedTool) {

    tool = selectedTool;

    document
        .querySelectorAll('.tool-btn')
        .forEach(btn => btn.classList.remove('active'));

    const targetBtn =
        document.getElementById(`btn-${selectedTool}`);

    if (targetBtn) {
        targetBtn.classList.add('active');
    }

    const sizeInput =
        document.getElementById('size');

    const massInput =
        document.getElementById('mass');

    const nameInput =
        document.getElementById('name');

    const colorInput =
        document.getElementById('color');

    const fixedCheck =
        document.getElementById('fixed');

    const hint =
        document.getElementById('hint-text');

    const rand =
        randomNames[
            Math.floor(Math.random() * randomNames.length)
        ];

    if (
        !sizeInput ||
        !massInput ||
        !nameInput ||
        !colorInput ||
        !fixedCheck ||
        !hint
    ) return;

    if (selectedTool === 'star') {

        sizeInput.value = 30;
        massInput.value = 8000;
        colorInput.value = "#ffcc00";

        nameInput.value = rand;

        fixedCheck.checked = true;

        hint.innerText =
            "Кликните, чтобы разместить неподвижное светило";

    } else if (selectedTool === 'planet') {

        sizeInput.value = 14;
        massInput.value = 400;
        colorInput.value = "#00aaff";

        nameInput.value =
            "Планета-" + Math.floor(Math.random() * 99);

        fixedCheck.checked = false;

        hint.innerText =
            "Потяните и отпустите для запуска";

    } else if (selectedTool === 'blackhole') {

        sizeInput.value = 16;
        massInput.value = 25000;
        colorInput.value = "#000000";

        nameInput.value = "Сингулярность";

        fixedCheck.checked = true;

        hint.innerText =
            "Абсолютная гравитация";

    } else if (selectedTool === 'meteor') {

        sizeInput.value = 6;
        massInput.value = 40;
        colorInput.value = "#887766";

        nameInput.value =
            "Метеор-" + Math.floor(Math.random() * 99);

        fixedCheck.checked = false;

        hint.innerText =
            "Быстрое космическое тело";
    }
}

/* =========================
   PAUSE
========================= */

function togglePause() {

    isPaused = !isPaused;

    const pauseBtn =
        document.getElementById('pauseBtn');

    if (pauseBtn) {

        pauseBtn.innerText =
            isPaused
            ? "▶️ Старт"
            : "⏸ Пауза";
    }
}

/* =========================
   CLEAR
========================= */

function clearSpace() {

    bodies.length = 0;
    particles.length = 0;

    totalTicks = 0;

    camera = {
        x: width / 2,
        y: height / 2
    };

    zoom = 1.0;

    if (mobileZoom) {
        mobileZoom.value = 1;
    }

    updateTimeText();
}

/* =========================
   TIME
========================= */

function updateTimeText() {

    const totalHours =
        Math.floor(totalTicks / 60);

    const days =
        Math.floor(totalHours / 24);

    const hours =
        totalHours % 24;

    const timeTextElement =
        document.getElementById('time-text');

    if (timeTextElement) {

        timeTextElement.innerText =
            `${days}д ${hours}ч`;
    }
}

/* =========================
   UNIQUE NAME
========================= */

function getUniqueName(baseName) {

    let uniqueName = baseName;
    let counter = 1;

    while (
        bodies.some(
            b =>
            b.name.toLowerCase() ===
            uniqueName.toLowerCase()
        )
    ) {

        uniqueName =
            `${baseName} #${counter}`;

        counter++;
    }

    return uniqueName;
}

/* =========================
   CREATE BODY
========================= */

function createBody(
    x,
    y,
    vx,
    vy,
    radius,
    mass,
    color,
    type,
    name,
    fixed
) {

    const finalName =
        getUniqueName(name);

    bodies.push({

        x,
        y,

        vx,
        vy,

        radius,
        mass,

        color,
        type,

        name: finalName,

        fixed,

        trail: []
    });
}

/* =========================
   SCREEN -> WORLD
========================= */

function screenToWorld(screenX, screenY) {

    return {

        x:
            (screenX - camera.x) / zoom,

        y:
            (screenY - camera.y) / zoom
    };
}

/* =========================
   ZOOM PC
========================= */

canvas.addEventListener('wheel', (e) => {

    if (isMobile) return;

    e.preventDefault();

    const zoomFactor = 1.1;

    const oldZoom = zoom;

    if (e.deltaY < 0) {

        zoom =
            Math.min(
                MAX_ZOOM,
                zoom * zoomFactor
            );

    } else {

        zoom =
            Math.max(
                MIN_ZOOM,
                zoom / zoomFactor
            );
    }

    camera.x =
        e.clientX -
        (e.clientX - camera.x) * (zoom / oldZoom);

    camera.y =
        e.clientY -
        (e.clientY - camera.y) * (zoom / oldZoom);

    if (mobileZoom) {
        mobileZoom.value = zoom;
    }
});

/* =========================
   POINTER DOWN
========================= */

canvas.addEventListener('pointerdown', (e) => {

    const panelSettings =
        document.getElementById('settingsContent');

    if (
        e.clientX < 340 &&
        panelSettings &&
        panelSettings.style.display !== 'none' &&
        !isMobile
    ) return;

    /* MOBILE CAMERA */

    if (isMobile && mobileMode === 'move') {

        isPanning = true;

        startPan.x = e.clientX - camera.x;
        startPan.y = e.clientY - camera.y;

        return;
    }

    /* MOBILE ZOOM BLOCK */

    if (isMobile && mobileMode === 'zoom') {
        return;
    }

    /* PC CAMERA */

    if (
        !isMobile &&
        (
            e.button === 1 ||
            e.button === 2 ||
            (e.button === 0 && e.ctrlKey)
        )
    ) {

        isPanning = true;

        startPan.x = e.clientX - camera.x;
        startPan.y = e.clientY - camera.y;

        e.preventDefault();

        return;
    }

    /* CREATE OBJECT */

    isDragging = true;

    dragStart.x = e.clientX;
    dragStart.y = e.clientY;

    dragCurrent.x = e.clientX;
    dragCurrent.y = e.clientY;
});

/* =========================
   POINTER MOVE
========================= */

canvas.addEventListener('pointermove', (e) => {

    if (isPanning) {

        camera.x =
            e.clientX - startPan.x;

        camera.y =
            e.clientY - startPan.y;

        return;
    }

    if (isDragging) {

        dragCurrent.x = e.clientX;
        dragCurrent.y = e.clientY;
    }
});

/* =========================
   POINTER UP
========================= */

canvas.addEventListener('pointerup', (e) => {

    if (isPanning) {

        isPanning = false;
        return;
    }

    if (!isDragging) return;

    isDragging = false;

    const worldPos =
        screenToWorld(
            dragStart.x,
            dragStart.y
        );

    const radius =
        Number(document.getElementById('size').value);

    const mass =
        Number(document.getElementById('mass').value);

    const color =
        document.getElementById('color').value;

    const name =
        document.getElementById('name').value;

    const fixed =
        document.getElementById('fixed').checked;

    const dragDistanceX =
        e.clientX - dragStart.x;

    const dragDistanceY =
        e.clientY - dragStart.y;

    const totalDragDistance =
        Math.sqrt(
            dragDistanceX * dragDistanceX +
            dragDistanceY * dragDistanceY
        );

    const vx =
        (dragStart.x - e.clientX)
        * 0.1
        / zoom;

    const vy =
        (dragStart.y - e.clientY)
        * 0.1
        / zoom;

    createBody(
        worldPos.x,
        worldPos.y,
        vx,
        vy,
        radius,
        mass,
        color,
        tool,
        name,
        fixed
    );

    if (typeof SoundEngine !== 'undefined') {

        if (totalDragDistance > 5) {

            SoundEngine.playLaunch();

        } else {

            SoundEngine.playSetObject();
        }
    }
});

/* =========================
   CONTEXT MENU
========================= */

canvas.addEventListener(
    'contextmenu',
    e => e.preventDefault()
);

/* =========================
   SOLAR SYSTEM
========================= */

function generateSolarSystem() {

    clearSpace();

    camera = {
        x: width / 2,
        y: height / 2
    };

    zoom = 1.0;

    createBody(
        0,
        0,
        0,
        0,
        32,
        9000,
        '#ffbb00',
        'star',
        'Солнце',
        true
    );

    const orbitRadii = [140, 220, 310];

    const planetColors = [
        '#00ffcc',
        '#4da6ff',
        '#ff944d'
    ];

    const planetNames = [
        'Венера',
        'Земля',
        'Марс'
    ];

    orbitRadii.forEach((dist, idx) => {

        const angle =
            (idx * Math.PI / 1.5);

        const pX =
            Math.cos(angle) * dist;

        const pY =
            Math.sin(angle) * dist;

        const vMag =
            Math.sqrt((G * 9000) / dist);

        const vx =
            -Math.sin(angle) * vMag;

        const vy =
            Math.cos(angle) * vMag;

        const pRadius =
            10 + idx * 2;

        const pMass =
            pRadius * 35;

        createBody(
            pX,
            pY,
            vx,
            vy,
            pRadius,
            pMass,
            planetColors[idx],
            'planet',
            planetNames[idx],
            false
        );
    });
}

/* =========================
   EXPLOSION
========================= */

function spawnExplosion(x, y, color) {

    for (let i = 0; i < 12; i++) {

        const pAngle =
            Math.random() * Math.PI * 2;

        const pSpd =
            Math.random() * 3 + 1;

        particles.push({

            x,
            y,

            vx:
                Math.cos(pAngle) * pSpd,

            vy:
                Math.sin(pAngle) * pSpd,

            alpha: 1,

            color,

            size:
                Math.random() * 2 + 1
        });
    }
}

/* =========================
   COLOR BLEND
========================= */

function blendColors(color1, color2, weight) {

    const c1 =
        parseInt(color1.slice(1), 16);

    const c2 =
        parseInt(color2.slice(1), 16);

    const r =
        Math.round(
            ((c1 >> 16) & 255) * (1 - weight)
            +
            ((c2 >> 16) & 255) * weight
        );

    const g =
        Math.round(
            ((c1 >> 8) & 255) * (1 - weight)
            +
            ((c2 >> 8) & 255) * weight
        );

    const b =
        Math.round(
            (c1 & 255) * (1 - weight)
            +
            (c2 & 255) * weight
        );

    return `#${(
        (1 << 24)
        +
        (r << 16)
        +
        (g << 8)
        +
        b
    ).toString(16).slice(1)}`;
}

/* =========================
   PHYSICS
========================= */

function singlePhysicsTick() {

    totalTicks++;

    for (let i = 0; i < bodies.length; i++) {

        const a = bodies[i];

        for (let j = i + 1; j < bodies.length; j++) {

            const b = bodies[j];

            const dx = b.x - a.x;
            const dy = b.y - a.y;

            const distSq =
                dx * dx + dy * dy;

            const dist =
                Math.sqrt(distSq);

            /* COLLISION */

            if (
                dist <
                (a.radius + b.radius) * 0.95
            ) {

                const bigger =
                    a.mass >= b.mass ? a : b;

                const smaller =
                    a.mass >= b.mass ? b : a;

                const isBothBlackHoles =
                    (
                        a.type === 'blackhole'
                        &&
                        b.type === 'blackhole'
                    );

                const isBlackHoleDevouring =
                    (
                        bigger.type === 'blackhole'
                        &&
                        smaller.type !== 'blackhole'
                    );

                if (!bigger.fixed) {

                    bigger.vx =
                        (
                            bigger.vx * bigger.mass
                            +
                            smaller.vx * smaller.mass
                        )
                        /
                        (
                            bigger.mass + smaller.mass
                        );

                    bigger.vy =
                        (
                            bigger.vy * bigger.mass
                            +
                            smaller.vy * smaller.mass
                        )
                        /
                        (
                            bigger.mass + smaller.mass
                        );
                }

                bigger.radius =
                    Math.max(
                        bigger.radius,
                        Math.sqrt(
                            bigger.radius * bigger.radius
                            +
                            smaller.radius * smaller.radius * 0.3
                        )
                    );

                bigger.color =
                    blendColors(
                        bigger.color,
                        smaller.color,
                        smaller.mass
                        /
                        (
                            bigger.mass + smaller.mass
                        )
                    );

                bigger.mass += smaller.mass;

                spawnExplosion(
                    smaller.x,
                    smaller.y,
                    smaller.color
                );

                if (
                    typeof SoundEngine !== 'undefined'
                ) {

                    if (isBothBlackHoles) {

                        SoundEngine.playBinaryBlackHole();

                    } else if (isBlackHoleDevouring) {

                        SoundEngine.playDevouring();

                    } else {

                        SoundEngine.playExplosion();
                    }
                }

                bodies.splice(
                    bodies.indexOf(smaller),
                    1
                );

                i--;

                break;
            }

            /* GRAVITY */

            const forceMag =
                (
                    G * a.mass * b.mass
                )
                /
                (
                    distSq + SOFTENING
                );

            const fx =
                (
                    dx / (dist + 0.1)
                )
                *
                forceMag;

            const fy =
                (
                    dy / (dist + 0.1)
                )
                *
                forceMag;

            if (!a.fixed) {

                a.vx += fx / a.mass;
                a.vy += fy / a.mass;
            }

            if (!b.fixed) {

                b.vx -= fx / b.mass;
                b.vy -= fy / b.mass;
            }
        }

        if (!a.fixed) {

            a.x += a.vx;
            a.y += a.vy;
        }

        a.trail.push({
            x: a.x,
            y: a.y
        });

        if (a.trail.length > 20) {

            a.trail.shift();
        }
    }

    /* PARTICLES */

    for (
        let i = particles.length - 1;
        i >= 0;
        i--
    ) {

        const p = particles[i];

        p.x += p.vx;
        p.y += p.vy;

        p.alpha -= 0.02;

        if (p.alpha <= 0) {

            particles.splice(i, 1);
        }
    }
}

/* =========================
   UPDATE
========================= */

function updatePhysics() {

    if (
        isPaused
        ||
        timeWarp === 0
    ) return;

    let steps =
        Math.floor(timeWarp);

    let remainder =
        timeWarp - steps;

    for (let s = 0; s < steps; s++) {

        singlePhysicsTick();
    }

    if (
        remainder > 0
        &&
        Math.random() < remainder
    ) {

        singlePhysicsTick();
    }

    if (totalTicks % 10 === 0) {

        updateTimeText();
    }
}

/* =========================
   RENDER
========================= */

function render() {

    ctx.fillStyle = '#020205';

    ctx.fillRect(
        0,
        0,
        width,
        height
    );

    ctx.save();

    ctx.translate(
        camera.x,
        camera.y
    );

    ctx.scale(
        zoom,
        zoom
    );

    /* TRAILS */

    bodies.forEach(body => {

        if (body.trail.length < 2) return;

        ctx.beginPath();

        ctx.strokeStyle = body.color;

        ctx.globalAlpha = 0.12;

        ctx.lineWidth =
            Math.max(
                0.5,
                (body.radius * 0.3) / zoom
            );

        ctx.moveTo(
            body.trail[0].x,
            body.trail[0].y
        );

        for (
            let i = 1;
            i < body.trail.length;
            i++
        ) {

            ctx.lineTo(
                body.trail[i].x,
                body.trail[i].y
            );
        }

        ctx.stroke();

        ctx.globalAlpha = 1.0;
    });

    /* OBJECTS */

    bodies.forEach(body => {

        if (body.type === 'blackhole') {

            let grad =
                ctx.createRadialGradient(
                    body.x,
                    body.y,
                    body.radius,
                    body.x,
                    body.y,
                    body.radius * 2.5
                );

            grad.addColorStop(
                0,
                'rgba(255, 60, 0, 1)'
            );

            grad.addColorStop(
                0.3,
                'rgba(100, 0, 220, 0.4)'
            );

            grad.addColorStop(
                1,
                'rgba(0, 0, 0, 0)'
            );

            ctx.beginPath();

            ctx.arc(
                body.x,
                body.y,
                body.radius * 2.5,
                0,
                Math.PI * 2
            );

            ctx.fillStyle = grad;

            ctx.fill();

            ctx.beginPath();

            ctx.arc(
                body.x,
                body.y,
                body.radius,
                0,
                Math.PI * 2
            );

            ctx.fillStyle = '#000000';

            ctx.fill();

        } else if (body.type === 'star') {

            let glow =
                ctx.createRadialGradient(
                    body.x,
                    body.y,
                    body.radius * 0.1,
                    body.x,
                    body.y,
                    body.radius * 2
                );

            glow.addColorStop(0, '#ffffff');
            glow.addColorStop(0.2, body.color);
            glow.addColorStop(1, 'rgba(0,0,0,0)');

            ctx.beginPath();

            ctx.arc(
                body.x,
                body.y,
                body.radius * 2,
                0,
                Math.PI * 2
            );

            ctx.fillStyle = glow;

            ctx.fill();

        } else {

            let planetGrad =
                ctx.createRadialGradient(
                    body.x - body.radius * 0.2,
                    body.y - body.radius * 0.2,
                    body.radius * 0.05,
                    body.x,
                    body.y,
                    body.radius
                );

            planetGrad.addColorStop(0, '#ffffff');
            planetGrad.addColorStop(0.3, body.color);
            planetGrad.addColorStop(1, '#02020a');

            ctx.beginPath();

            ctx.arc(
                body.x,
                body.y,
                body.radius,
                0,
                Math.PI * 2
            );

            ctx.fillStyle = planetGrad;

            ctx.fill();
        }

        ctx.fillStyle =
            'rgba(255,255,255,0.6)';

        let fontSize =
            Math.max(
                9,
                Math.min(
                    14,
                    11 / zoom
                )
            );

        ctx.font =
            `${fontSize}px monospace`;

        ctx.textAlign = 'center';

        ctx.fillText(
            body.name,
            body.x,
            body.y - body.radius - (6 / zoom)
        );
    });

    /* PARTICLES */

    particles.forEach(p => {

        ctx.save();

        ctx.globalAlpha = p.alpha;

        ctx.fillStyle = p.color;

        ctx.beginPath();

        ctx.arc(
            p.x,
            p.y,
            p.size,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.restore();
    });

    ctx.restore();

    /* DRAG LINE */

    if (isDragging) {

        ctx.beginPath();

        ctx.strokeStyle = '#00ffcc';

        ctx.lineWidth = 2;

        ctx.moveTo(
            dragStart.x,
            dragStart.y
        );

        ctx.lineTo(
            dragCurrent.x,
            dragCurrent.y
        );

        ctx.stroke();
    }
}

/* =========================
   LOOP
========================= */

function loop() {

    updatePhysics();

    render();

    requestAnimationFrame(loop);
}

/* =========================
   START
========================= */

window.addEventListener(
    'DOMContentLoaded',
    () => {

        setTool('star');

        loop();
    }
);