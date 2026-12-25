"use strict";
const $ = (s) => document.querySelector(s),
  root = document.documentElement;
const { sin, cos, PI, hypot } = Math,
  tau = 2 * PI;
let running = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let visible = true,
  t = 0,
  last = 0,
  frame = 0,
  mode = 0,
  yaw = 0,
  pitch = 0,
  dragging = false;
const canvas = $("#art"),
  ctx = canvas.getContext("2d");
let W, H;
function resize() {
  const scale = Math.min(devicePixelRatio, 2);
  W = canvas.clientWidth;
  H = canvas.clientHeight;
  canvas.width = W * scale;
  canvas.height = H * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  paint();
}
const unit = ([x, y, z]) => {
  const s = hypot(x, y, z) || 1;
  return [x / s, y / s, z / s];
};
const cross = ([a, b, c], [x, y, z]) => [
  b * z - c * y,
  c * x - a * z,
  a * y - b * x,
];
function curve(a) {
  if (mode === 1)
    return [2.2 * cos(a), 2.2 * sin(a), 1.15 * sin(4 * a + t * 0.5)];
  if (mode === 2) return [2.35 * sin(a), 1.8 * sin(2 * a), 1.24 * cos(a)];
  const r = 2 + 0.87 * cos(3 * a);
  return [r * cos(2 * a), r * sin(2 * a), 1.04 * sin(3 * a)];
}
const dust = Array.from({ length: 200 }, () => [
  Math.random(),
  Math.random(),
  Math.random(),
]);
function paint() {
  const g = ctx,
    S = Math.min(W, H),
    m = S * 0.115;
  g.clearRect(0, 0, W, H);
  g.save();
  g.translate(W * 0.5, H * 0.456);
  for (const [x, y, z] of dust) {
    g.fillStyle = "rgba(238,195,167," + (0.22 + 0.2 * sin(t + z * 30)) + ")";
    g.fillRect((x - 0.5) * S, (y - 0.5) * S, z * 2, z * 2);
  }
  const A = 0.33 + 0.35 * sin(0.45 * t) + pitch,
    B = yaw + 0.42 * sin(0.32 * t),
    C = -0.28 + 0.11 * t;
  const ca = cos(A),
    sa = sin(A),
    cb = cos(B),
    sb = sin(B),
    cc = cos(C),
    sc = sin(C);
  function project(x, y, z) {
    const u = x * cb + z * sb,
      v = z * cb - x * sb,
      h = y * ca - v * sa,
      d = y * sa + v * ca,
      k = (m * 11) / (11 - d);
    return [(u * cc - h * sc) * k, (u * sc + h * cc) * k, d];
  }
  g.strokeStyle = "#63586955";
  g.lineWidth = 0.8;
  for (let i = 0; i < 2; i++) {
    g.beginPath();
    g.ellipse(
      0,
      0,
      S * (0.436 + i * 0.018),
      S * (0.35 + i * 0.018),
      -0.53,
      0,
      tau,
    );
    g.stroke();
  }
  const rings = [],
    N = W < 480 ? 215 : 320;
  for (let i = 0; i < N; i++) {
    const a = (tau * i) / N,
      p = curve(a),
      next = curve(a + 0.001);
    const tangent = unit(next.map((v, j) => v - p[j]));
    const n = unit(cross(tangent, [0, 0, 1])),
      b = cross(tangent, n);
    const radius =
      0.59 + 0.085 * sin(6 * a + t * 1.7) + 0.042 * cos(12 * a - t);
    let ring = [];
    for (let j = 0; j < 48; j++) {
      const angle = (j * tau) / 48 + 2 * a + 0.3 * t;
      const r = radius * (1 + 0.075 * sin(angle * 5 + t + a * 4)),
        u = r * cos(angle),
        v = r * sin(angle);
      ring.push(
        project(
          p[0] + u * n[0] + v * b[0],
          p[1] + u * n[1] + v * b[1],
          p[2] + u * n[2] + v * b[2],
        ),
      );
    }
    rings.push({ i, ring, z: project(...p)[2], a });
  }
  const ordered = rings.slice().sort((a, b) => a.z - b.z);
  for (const { i, ring, z, a } of ordered) {
    const prev = rings[(i + N - 1) % N].ring;
    const f = Math.max(0, Math.min(1, 0.52 + z * 0.18)),
      warm = 0.5 + 0.5 * cos(a * 3 - t * 0.56);
    const hue =
      mode === 1
        ? 170 + 58 * warm
        : mode === 2
          ? 255 + 65 * warm
          : 279 + 107 * warm;
    const light = 34 + f * 37;
    g.beginPath();
    for (const q of ring) g.lineTo(q[0], q[1]);
    g.closePath();
    g.fillStyle = "rgba(13,10,19,.22)";
    g.fill();
    g.lineWidth = 0.55 + f * 0.52;
    g.strokeStyle =
      "hsla(" + hue + ",100%," + light + "%," + (0.36 + f * 0.58) + ")";
    g.stroke();
    g.beginPath();
    for (let j = 0; j < 48; j += 3) {
      g.moveTo(prev[j][0], prev[j][1]);
      g.lineTo(ring[j][0], ring[j][1]);
    }
    g.strokeStyle = "hsla(" + hue + ",100%,81%,.42)";
    g.stroke();
    if (i % 4 === 0) {
      const q = ring[0];
      g.fillStyle = "#fff3d8";
      g.fillRect(q[0], q[1], 1.6, 1.6);
    }
  }
  for (let j = 0; j < 3; j++) {
    const a = t * 0.4 + (tau * j) / 3,
      x = 0.436 * S * cos(a),
      y = 0.35 * S * sin(a);
    g.save();
    g.rotate(-0.53);
    g.translate(x, y);
    g.rotate(0.53);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 19);
    grad.addColorStop(0, "#ff906b");
    grad.addColorStop(1, "#ff774000");
    g.fillStyle = grad;
    g.fillRect(-20, -20, 40, 40);
    g.fillStyle = "#fff";
    g.fillRect(-0.6, -6, 1.2, 12);
    g.fillRect(-6, -0.6, 12, 1.2);
    g.restore();
  }
  g.restore();
}
function loop(now) {
  if (!running || !visible) return;
  if (now - last >= 32) {
    t += Math.min(now - last, 60) / 1000;
    last = now;
    paint();
  }
  frame = requestAnimationFrame(loop);
}
function motion() {
  cancelAnimationFrame(frame);
  root.classList.toggle("still", !running);
  $("#motion").textContent = running ? "Ⅱ Pause motion" : "▷ Play motion";
  if (visible && running) frame = requestAnimationFrame(loop);
}
$("#motion").onclick = () => {
  running = !running;
  root.classList.add("enabled");
  motion();
};
$("#form").onclick = (e) => {
  mode = (mode + 1) % 3;
  e.target.textContent = ["01 / Trefoil →", "02 / Ripple →", "03 / Infinity →"][
    mode
  ];
  yaw = pitch = 0;
  paint();
};
canvas.onpointerdown = (e) => {
  dragging = true;
  canvas.setPointerCapture(e.pointerId);
};
canvas.onlostpointercapture = () => (dragging = false);
canvas.onpointermove = (e) => {
  if (dragging) {
    yaw += e.movementX * 0.009;
    pitch += e.movementY * 0.009;
    paint();
  }
};
new ResizeObserver(resize).observe(canvas);
new IntersectionObserver((es) => {
  visible = es[0].isIntersecting;
  motion();
}).observe(canvas);
$(".ticker").append($(".ticker div").cloneNode(true));
const io = new IntersectionObserver((entries) =>
  entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.remove("wait");
      io.unobserve(e.target);
    }
  }),
);
document.querySelectorAll(".case,.pull,.bio").forEach((e) => {
  e.classList.add("reveal", "wait");
  io.observe(e);
});
document.querySelectorAll(".viz").forEach(
  (v) =>
    (v.onpointermove = (e) => {
      const r = v.getBoundingClientRect();
      v.style.setProperty("--px", e.clientX - r.left + "px");
      v.style.setProperty("--py", e.clientY - r.top + "px");
    }),
);
addEventListener(
  "scroll",
  () =>
    ($(".progress").style.transform =
      "scaleX(" + scrollY / (root.scrollHeight - innerHeight) + ")"),
  { passive: true },
);
function button(parent, label, fn) {
  const b = document.createElement("button");
  b.setAttribute("aria-label", label);
  b.title = label;
  b.onclick = fn;
  $(parent).append(b);
  return b;
}
for (const [i, ms, won] of results.trace) {
  const info =
    "Attempt " +
    (i + 1) +
    " · " +
    ms.toFixed(2) +
    " ms · " +
    (won ? "Approved" : "Already decided");
  const b = button("#race", info, () => ($("#raceInfo").textContent = info));
  b.textContent = String(i + 1).padStart(2, "0");
  b.style.setProperty("--d", i * 28 + "ms");
  if (won) b.className = "win";
}
$("#replay").onclick = () => {
  const r = $("#race");
  r.classList.remove("play");
  void r.offsetWidth;
  r.classList.add("play");
  $("#raceInfo").textContent = "Recorded attempts shown in submission order.";
};
const sel = $("#question"),
  cut = $("#cut");
results.queries.forEach(([q], i) => {
  sel.add(new Option(q, i));
  button("#bars", q, () => {
    sel.selectedIndex = i;
    score();
  });
});
function score() {
  const threshold = cut.value / 100;
  $("#value").textContent = threshold.toFixed(2);
  let correct = 0;
  results.queries.forEach(([q, truth, base, key, similarity], i) => {
    const pred = similarity >= threshold ? key : null,
      ok = pred === truth,
      active = sel.selectedIndex === i,
      b = $("#bars").children[i];
    if (ok) correct++;
    b.classList.toggle("bad", !ok);
    b.classList.toggle("active", active);
    b.setAttribute("aria-label", q + (ok ? " Correct" : " Incorrect"));
    if (active)
      $("#finding").textContent =
        (ok ? "Correct" : "Miss") +
        " · Similarity " +
        similarity.toFixed(2) +
        " · Expected " +
        (truth || "abstention") +
        ". " +
        (results.docs[pred] || "No supporting passage returned.");
  });
  $("#tally").textContent = correct + " / 13 correct";
}
$("#reset").onclick = () => {
  sel.selectedIndex = 12;
  cut.value = 25;
  score();
};
sel.onchange = cut.oninput = score;
$("#reset").click();
const names = ["setosa", "versicolor", "virginica"];
results.points.forEach(([x, y, truth, pred], i) => {
  const info =
    "#" +
    (i + 1) +
    " · " +
    x +
    " × " +
    y +
    " cm · Actual " +
    names[truth] +
    " · Predicted " +
    names[pred];
  const b = button("#plot", info, () => ($("#specimen").textContent = info));
  b.textContent = truth === pred ? "●" : "×";
  b.style.left = (x / 7) * 100 + "%";
  b.style.bottom = (y / 2.8) * 100 + "%";
  if (truth !== pred) b.className = "bad";
});
$("#miss").onclick = (e) => {
  const on = $("#plot").classList.toggle("errors");
  e.target.textContent = on ? "Show all" : "Show errors";
  if (on) $("#plot .bad").click();
  else
    $("#specimen").textContent =
      "Choose a sample to compare prediction and label.";
};

// Illustrative walkthroughs only. No requests leave the browser.
const stories = {
  positions: [
    "Position lookup",
    [
      [
        "Question",
        "What do I hold in Fund A?",
        "The assistant selects the positions tool.",
      ],
      [
        "Access",
        "Workspace A · role verified",
        "The server checks identity and permissions before reading positions.",
      ],
      [
        "Tool call",
        "Fund A · 3 holdings",
        "The tool requests only data in the authorized workspace.",
      ],
      [
        "MCP app",
        "50% / 30% / 20%",
        "The app displays the three weights for comparison.",
      ],
    ],
  ],
  trade: [
    "Order update",
    [
      [
        "Event",
        "Order 42 · filled",
        "An execution event arrives through Kafka.",
      ],
      [
        "Consumer",
        "Position +100",
        "The service applies the update and records that it processed the event.",
      ],
      [
        "Retry",
        "Position still +100",
        "A repeated event has no additional effect on the position.",
      ],
      [
        "Dashboard",
        "100 shares",
        "SignalR pushes the position to the trader’s React view.",
      ],
    ],
  ],
  fix: [
    "Replay simulation",
    [
      [
        "Receive",
        "Fill A · +100 shares",
        "The gateway stores the original execution report and resolves its owner.",
      ],
      [
        "Book",
        "1 booking · 100 shares",
        "The downstream system acknowledges the trade. The connection drops.",
      ],
      [
        "Replay",
        "2 reports · 1 booking",
        "The broker resends fill A. Its execution identity matches the recorded fill, so the position stays at 100.",
      ],
      [
        "Correct",
        "100 → 80 shares",
        "A distinct correction references fill A. The gateway links both versions and applies the −20 share change once.",
      ],
    ],
  ],
  career: [
    "Application review",
    [
      [
        "Discover",
        "3 open roles",
        "One role lacks evidence of eligibility from India. Two remain for ranking.",
      ],
      [
        "Rank",
        "2 eligible · 1 shortlisted",
        "I choose the opening that best matches my skills.",
      ],
      [
        "Prepare",
        "Draft ready",
        "CareerPilot selects verified experience and helps fill a supported form.",
      ],
      [
        "Review",
        "Approval required",
        "I inspect the answers. Any change to the form invalidates the approval before submission.",
      ],
    ],
  ],
};
for (const el of document.querySelectorAll("[data-flow]")) {
  const [name, steps] = stories[el.dataset.flow];
  el.innerHTML =
    '<div class="cap"></div><div class="path"></div><div class="result" aria-live="polite"><strong></strong><p></p></div><div class="advance"><button>← Back</button><button></button></div>';
  el.querySelector(".cap").textContent = name + " / Example";
  const path = el.querySelector(".path"),
    output = el.querySelector(".result"),
    [back, next] = el.querySelectorAll(".advance button");
  let current = 0;
  const nodes = steps.map(([label], i) => {
    const btn = document.createElement("button");
    btn.textContent = label;
    btn.onclick = () => show(i);
    path.append(btn);
    return btn;
  });
  function show(i) {
    current = i;
    nodes.forEach((n, j) => {
      n.setAttribute("aria-pressed", String(i === j));
      n.classList.toggle("passed", j < i);
    });
    output.querySelector("strong").textContent = steps[i][1];
    output.querySelector("p").textContent = steps[i][2];
    back.disabled = i === 0;
    next.textContent =
      i === steps.length - 1 ? "Restart ↺" : steps[i + 1][0] + " →";
    if (running)
      output.animate(
        [
          { opacity: 0, transform: "translateY(8px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 320 },
      );
  }
  back.onclick = () => show(Math.max(current - 1, 0));
  next.onclick = () => show((current + 1) % steps.length);
  show(0);
}
