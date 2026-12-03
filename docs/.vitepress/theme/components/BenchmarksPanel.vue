<template>
  <section class="bench" id="benchmarks" ref="root">
    <div class="container">
      <div class="bench-head">
        <span class="eyebrow">observability &amp; benchmarks</span>
        <h2>Numbers you can reproduce.</h2>
        <p class="bench-sub">
          The bundled benchmark harness drives a concurrency ramp and reports
          throughput, latency percentiles and per-level RSS. CI runs it for
          regression.
        </p>
      </div>

      <div class="bench-grid">
        <ul class="bench-stats">
          <li
            v-for="(s, i) in stats"
            :key="s.label"
            class="bench-stat card"
            :style="{ '--d': i * 60 + 'ms' }"
          >
            <span
              class="bnum mono"
              data-count
              :data-value="s.value"
              :data-prefix="s.prefix || ''"
              :data-suffix="s.suffix || ''"
              >0</span
            >
            <span class="blabel">{{ s.label }}</span>
            <span class="bsub">{{ s.sub }}</span>
          </li>
        </ul>

        <div class="bench-chart card" ref="chart">
          <div class="bench-chart-head">
            <span class="bars-title mono">head-to-head</span>
            <div class="bench-toggle" role="tablist" aria-label="Benchmark metric">
              <button
                v-for="m in metrics"
                :key="m.key"
                class="bench-tog"
                :class="{ active: m.key === active }"
                role="tab"
                :aria-selected="m.key === active"
                type="button"
                @click="active = m.key"
              >
                {{ m.label }}
              </button>
            </div>
          </div>

          <div class="bar-list">
            <div
              v-for="(f, i) in frameworks"
              :key="f.name"
              class="bar-row"
              :class="{ accent: f.accent }"
              @mouseenter="tip = i"
              @mouseleave="tip = null"
              @focusin="tip = i"
              tabindex="0"
            >
              <span class="bar-name">{{ f.name }}</span>
              <div class="bar-track">
                <span
                  class="bar"
                  :class="{ zero: f.accent }"
                  :style="{ '--w': pct(f, active) + '%' }"
                ></span>
              </div>
              <span class="bar-val mono">{{ valueFor(f, active) }}</span>
            </div>
          </div>

          <transition name="tip">
            <div v-if="tip !== null" class="bench-tip" role="status">
              <span class="bench-tip-name">{{ frameworks[tip].name }}</span>
              <span v-for="m in metrics" :key="m.key" class="bench-tip-row">
                <span>{{ m.label }}</span>
                <b class="mono">{{ valueFor(frameworks[tip], m.key) }}</b>
              </span>
            </div>
          </transition>

          <a
            class="bars-link"
            href="https://zerofmk.in/benchmark.html"
            target="_blank"
            rel="noopener"
            >See the methodology →</a
          >
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";

const stats = [
  { value: 10, suffix: "K+", label: "requests / sec", sub: "single binary" },
  {
    value: 5,
    prefix: "<",
    suffix: "ms",
    label: "p99 latency",
    sub: "under load",
  },
  { value: 50, suffix: " MiB", label: "RSS at speed", sub: "16–50 MiB range" },
  { value: 130, suffix: "+", label: "framework tests", sub: "with coverage" },
];

type MetricKey = "req" | "p99" | "rss" | "img";

interface Framework {
  name: string;
  accent: boolean;
  req: number;
  p99: number;
  rss: number;
  img: number;
}

const frameworks: Framework[] = [
  { name: "Zero", accent: true, req: 10300, p99: 4.8, rss: 50, img: 18 },
  { name: "Typical Go", accent: false, req: 3100, p99: 12, rss: 300, img: 26 },
  { name: "Typical Node", accent: false, req: 1200, p99: 41, rss: 400, img: 280 },
];

interface Metric {
  key: MetricKey;
  label: string;
  fmt: (v: number) => string;
}

const metrics: Metric[] = [
  { key: "req", label: "Req/sec", fmt: (v) => Math.round(v).toLocaleString() },
  { key: "p99", label: "p99 ms", fmt: (v) => v.toFixed(1) + " ms" },
  { key: "rss", label: "RSS", fmt: (v) => Math.round(v) + " MiB" },
  { key: "img", label: "Image", fmt: (v) => Math.round(v) + " MiB" },
];

const active = ref<MetricKey>("req");
const tip = ref<number | null>(null);

const root = ref<HTMLElement | null>(null);
const chart = ref<HTMLElement | null>(null);

function maxFor(key: MetricKey): number {
  return Math.max(...frameworks.map((f) => f[key]));
}

function pct(f: Framework, key: MetricKey): number {
  return Math.max(4, (f[key] / maxFor(key)) * 92);
}

function valueFor(f: Framework, key: MetricKey): string {
  const m = metrics.find((x) => x.key === key);
  return m ? m.fmt(f[key]) : String(f[key]);
}

function initCounters(scope: HTMLElement) {
  const els = Array.from(scope.querySelectorAll<HTMLElement>("[data-count]"));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const run = (el: HTMLElement) => {
    const target = parseFloat(el.dataset.value || "0");
    const suffix = el.dataset.suffix || "";
    const prefix = el.dataset.prefix || "";
    if (reduce) {
      el.textContent = prefix + Math.round(target) + suffix;
      return;
    }
    const dur = 1500,
      t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      const val = target * (1 - Math.pow(1 - p, 3));
      el.textContent =
        prefix + (val % 1 === 0 ? Math.round(val) : val.toFixed(1)) + suffix;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = prefix + Math.round(target) + suffix;
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting) {
          run(e.target as HTMLElement);
          io.unobserve(e.target);
        }
    },
    { threshold: 0.5 },
  );
  els.forEach((el) => io.observe(el));
}

onMounted(() => {
  if (!root.value) return;
  initCounters(root.value);
  if (chart.value)
    new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) e.target.classList.add("in");
      },
      { threshold: 0.3 },
    ).observe(chart.value);
});
</script>
