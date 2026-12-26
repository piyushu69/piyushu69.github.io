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
  reconcile: [
    "Trade comparison",
    [
      [
        "Read",
        "Trade C · 60 shares",
        "On the next business day, compare yesterday’s trades with a separate statement.",
      ],
      [
        "Match",
        "Statement · 50 shares",
        "Match the trade references before comparing quantities.",
      ],
      [
        "Compare",
        "10 shares apart",
        "The recorded quantity exceeds the statement by ten shares.",
      ],
      [
        "Flag",
        "Review required",
        "Show both values for investigation. A mismatch alone cannot establish which record is right.",
      ],
    ],
  ],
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
        "Trade 42 · filled",
        "An execution event arrives through Kafka.",
      ],
      [
        "Consumer",
        "Trade 42 · +100 shares",
        "The service applies the update and records that it processed the event.",
      ],
      [
        "Retry",
        "Trade 42 · still +100",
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
        "The position now includes 100 shares from fill A.",
      ],
      [
        "Replay",
        "Fill A · still 100 shares",
        "The broker resends fill A. Its execution identity matches the recorded fill, so the position stays at 100.",
      ],
      [
        "Correct",
        "Fill A · 100 → 80 shares",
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
        "I inspect the answers. A changed form or expired approval requires a fresh review.",
      ],
    ],
  ],
};
Object.assign(stories, {
  order: [
    "Order review",
    [
      ["Draft", "Buy 100 shares", "A trader prepares a ticket for review."],
      [
        "Review",
        "100 shares approved",
        "The trader confirms the details. The order passes the example compliance check.",
      ],
      [
        "Edit",
        "Quantity changed to 80",
        "A second edit changes the ticket while the first request is in progress.",
      ],
      [
        "Stop",
        "Review again",
        "The two quantities differ. The previous approval cannot authorize the edited order.",
      ],
    ],
  ],
  support: [
    "Answer sources",
    [
      [
        "Ask",
        "How do I check a fill?",
        "The assistant looks for instructions in the product guide.",
      ],
      [
        "Guide",
        "Open order history",
        "Documentation explains where to look. It cannot tell us whether a particular trade filled.",
      ],
      [
        "Follow up",
        "Did mine fill?",
        "The assistant keeps the selected order in context and requests its current status.",
      ],
      [
        "Live API",
        "40 of 100 filled",
        "The live result shows a partial fill. The other 60 shares are still open.",
      ],
    ],
  ],
  jobs: [
    "End-of-day run",
    [
      [
        "Validate",
        "Inputs ready",
        "Check that the account and business date match the requested calculation.",
      ],
      [
        "Accept",
        "Job 7 accepted",
        "The service returns a reference. The closing check is still on hold.",
      ],
      [
        "Poll",
        "Job 7 running",
        "Check the existing job rather than starting a duplicate.",
      ],
      [
        "Close",
        "Result verified",
        "The calculation finished for the requested date. The closing check can begin.",
      ],
    ],
  ],
  wake: [
    "Phrase detection",
    [
      [
        "Sample",
        "“Hey Nova, set a timer.”",
        "This fictional phrase illustrates how to identify a wake word.",
      ],
      [
        "Label",
        "Hey Nova",
        "Mark the activation phrase separately from the command that follows.",
      ],
      [
        "Compare",
        "“I met Nova today.”",
        "A name in a conversation should not trigger the assistant.",
      ],
      [
        "Test",
        "“Hey Nova, lights on.”",
        "The same wake phrase introduces a new command. The expected label is a match.",
      ],
    ],
  ],
  evaluation: [
    "Response review",
    [
      [
        "Prompt",
        "Did my export finish?",
        "A user asks an agent to check the status of a file.",
      ],
      [
        "Trace",
        "Tool result · queued",
        "The tool accepted the export. The agent replies that the file is ready.",
      ],
      [
        "Find gap",
        "Unsupported claim",
        "The response describes a completed export without evidence of completion.",
      ],
      [
        "Correct",
        "“Your export is queued.”",
        "Report the observed state and suggest checking again before downloading.",
      ],
    ],
  ],
  logs: [
    "Trace explorer",
    [
      [
        "Alert",
        "Checkout timed out",
        "Three services logged errors within the same second.",
      ],
      [
        "Group",
        "Request 16",
        "Filter out other requests and order the remaining events by time.",
      ],
      [
        "Trace",
        "Stock lookup · 3 s",
        "The inventory request stalled before checkout reported its timeout.",
      ],
      [
        "Inspect",
        "Check inventory latency",
        "Compare other traces to test this hypothesis. Timing alone cannot prove the cause.",
      ],
    ],
  ],
  invoice: [
    "Sample invoice",
    [
      [
        "Order",
        "2 shirts + 1 scarf",
        "Read the quantities and prices from a fictional order.",
      ],
      [
        "Shirts",
        "2 × ₹650 = ₹1,300",
        "Multiply the unit price by the shirt quantity.",
      ],
      ["Scarf", "1 × ₹300 = ₹300", "Add a separate line for the scarf."],
      [
        "Total",
        "₹1,600",
        "The invoice lists three items across two lines. The seller can verify the total.",
      ],
    ],
  ],
  hotel: [
    "Sample booking",
    [
      ["Dates", "12–14 October", "A guest requests one room for two nights."],
      ["Search", "2 rooms available", "Check availability across both nights."],
      [
        "Select",
        "Room B selected",
        "Review the stay dates and selected room before confirmation.",
      ],
      [
        "Book",
        "1 room remaining",
        "The confirmed reservation takes Room B out of availability for both nights.",
      ],
    ],
  ],
});
const variants = {
  positions: ["Order review", "order"],
  support: [
    "API timeout",
    [
      "Timeout",
      "Status unknown",
      "A failed lookup gives no evidence of a fill. Offer a fresh check or a support handoff.",
    ],
  ],
  jobs: [
    "Timeout",
    [
      "Hold",
      "Closing paused",
      "The status check timed out. Look up job 7 again before starting another calculation.",
    ],
  ],
  career: [
    "Form changed",
    [
      "Recheck",
      "New question added",
      "The form changed after approval. CareerPilot blocks submission until I review the revised answers in Chrome.",
    ],
  ],
};
const illustrations = {
  reconcile: ["60", "50", "+10", "Review"],
  positions: ["Fund A", "Access ✓", "3 holdings", "50·30·20"],
  order: ["100", "100 ✓", "80", "Blocked"],
  trade: ["#42", "+100", "+100", "100"],
  fix: ["A · 100", "100", "100", "80"],
  support: ["Question", "Guide", "Order", "40 / 100"],
  jobs: ["Date ✓", "Job 7", "Running", "Done"],
  career: ["3 roles", "2 eligible", "1 draft", "Review"],
  wake: ["Hey", "Nova", "Timer", ""],
  evaluation: ["Request", "Queued", "Ready?", "Queued"],
  logs: ["Web", "Checkout", "Stock", "3 s"],
  invoice: ["3 items", "₹1,300", "+ ₹300", "₹1,600"],
  hotel: ["2 nights", "2 rooms", "Room B", "1 left"],
};
for (const el of document.querySelectorAll("[data-flow]")) {
  const base = el.dataset.flow;
  let key = base,
    current = 0,
    timer,
    alt = false;
  el.innerHTML =
    '<div class="cap"><span></span><button class="play">▶ Play</button></div><div class="path"></div><div class="strip" aria-hidden="true"></div><div class="result" aria-live="polite"><strong></strong><p></p></div><div class="advance"><button>← Back</button><button></button></div>';
  const find = (s) => el.querySelector(s),
    play = find(".play"),
    path = find(".path"),
    strip = find(".strip"),
    [back, next] = el.querySelectorAll(".advance button");
  const variant = variants[base];
  const toggle = document.createElement("button");
  if (variant) {
    toggle.className = "variant";
    find(".result").before(toggle);
    toggle.onclick = () => {
      stop();
      alt = !alt;
      if (base === "positions") key = alt ? "order" : base;
      show(base === "positions" ? 0 : 3);
    };
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = "▶ Play";
  }
  const nodes = stories[base][1].map((_, i) => {
    const btn = document.createElement("button");
    btn.onclick = () => {
      stop();
      show(i);
    };
    path.append(btn);
    strip.append(document.createElement("span"));
    return btn;
  });
  function show(i) {
    current = i;
    const [name, steps] = stories[key];
    const branch = alt && base !== "positions";
    const step = (j) => (branch && j === 3 ? variant[1] : steps[j]);
    find(".cap span").textContent = name + " / Demo";
    if (variant) {
      toggle.textContent = alt
        ? base === "positions"
          ? "← Position lookup"
          : "← Normal flow"
        : "Try " + variant[0] + " ↗";
      toggle.setAttribute("aria-pressed", String(alt));
    }
    nodes.forEach((n, j) => {
      n.textContent = step(j)[0];
      n.setAttribute("aria-pressed", String(i === j));
      n.classList.toggle("passed", j < i);
      if (key === "wake") return;
      const tile = strip.children[j];
      tile.textContent = branch && j === 3 ? "Hold" : illustrations[key][j];
      tile.className = j > i ? "future" : j === i ? "now" : "";
    });
    if (key === "wake") {
      strip.replaceChildren(
        ...Array.from({ length: 38 }, (_, j) => {
          const bar = document.createElement("i");
          bar.style.height =
            15 + Math.abs(Math.sin(j * 1.42) * Math.cos(j * 0.24)) * 80 + "%";
          bar.className =
            i === 2
              ? "future"
              : i === 1 || i === 3
                ? j < 19
                  ? "now"
                  : "future"
                : "";
          return bar;
        }),
      );
    }
    find(".result strong").textContent = step(i)[1];
    find(".result p").textContent = step(i)[2];
    back.disabled = i === 0;
    next.textContent = i === 3 ? "Restart ↺" : step(i + 1)[0] + " →";
    if (running) {
      find(".result").animate(
        [
          { opacity: 0.2, transform: "translateY(6px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 320 },
      );
      strip.querySelectorAll(".now").forEach((n, j) =>
        n.animate([{ transform: "scaleY(.2)" }, { transform: "scaleY(1)" }], {
          duration: 360,
          delay: j * 18,
        }),
      );
    }
  }
  back.onclick = () => {
    stop();
    show(current - 1);
  };
  next.onclick = () => {
    stop();
    show((current + 1) % 4);
  };
  play.onclick = () => {
    if (timer) return stop();
    if (current === 3) show(0);
    play.textContent = "Ⅱ Pause";
    timer = setInterval(() => {
      show(current + 1);
      if (current === 3) stop();
    }, 3600);
  };
  $("#motion").addEventListener("click", stop);
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) stop();
  }).observe(el);
  show(0);
}
