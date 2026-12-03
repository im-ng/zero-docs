<template>
  <section class="ip" id="live">
    <div class="container ip-grid">
      <div class="ip-copy">
        <span class="eyebrow">try it live</span>
        <h2>Feel the rate limiter.</h2>
        <p class="ip-sub">
          Zero's limiter is a fixed window, <b>on by default</b> — no handler
          code. This mirrors it: hit <code>RATE_LIMIT_MAX</code> and every extra
          request gets <code>429</code> until the window resets.
        </p>
        <div class="ip-meta">
          <span class="mono"><b>{{ max }}</b> max / window</span>
          <span class="mono"><b>{{ windowSec }}s</b> window</span>
          <span class="mono"><b>429</b> + Retry-After</span>
        </div>

        <div class="ip-code card">
          <div class="term-bar">
            <span class="dot r"></span><span class="dot y"></span
            ><span class="dot g"></span>
            <span class="term-title mono">configs/.env</span>
          </div>
          <pre class="ip-pre mono"><code><span class="dim"># on by default — no handler code to enable</span>
RATE_LIMIT_ENABLE=<span class="num">true</span>
RATE_LIMIT_MAX=<span class="num">{{ max }}</span>          <span class="dim"># requests per window (default 100)</span>
RATE_LIMIT_WINDOW=<span class="num">{{ windowSec }}</span>       <span class="dim"># window, seconds (default 60)</span>
RATE_LIMIT_KEY=<span class="str">ip</span>          <span class="dim"># or header:X-Forwarded-For</span>

<span class="dim"># over max? -> 429 Too Many Requests + Retry-After</span></code></pre>
        </div>
      </div>

      <div class="ip-card card" :class="{ 'is-blocked': blocked }">
        <div class="ip-status" :class="statusClass" aria-live="polite">
          <span class="ip-dot"></span>
          <span class="ip-status-text mono">{{ statusText }}</span>
          <span class="ip-status-hint">{{ statusHint }}</span>
        </div>

        <div class="ip-bucket-wrap">
          <div class="ip-bucket-label mono">
            <span>requests left</span>
            <span class="ip-bucket-count"><b>{{ max - used }}</b> / {{ max }}</span>
          </div>
          <div class="ip-bucket" aria-hidden="true">
            <span
              v-for="n in max"
              :key="n"
              class="ip-pip"
              :class="{ filled: n <= max - used }"
            ></span>
          </div>

          <div class="ip-window-row mono">
            <span>window</span>
            <span><b>{{ Math.ceil(windowLeft) }}</b>s left</span>
          </div>
          <div class="ip-window-track" aria-hidden="true">
            <span
              class="ip-window-bar"
              :key="windowKey"
              :style="{ animationDuration: windowSec + 's' }"
            ></span>
          </div>
          <p class="ip-bucket-hint">
            fixed window — resets every {{ windowSec }}s, and Retry-After counts
            down with it
          </p>
        </div>

        <div class="ip-controls">
          <button
            class="btn btn-accent ip-send"
            type="button"
            @click="send"
            :disabled="auto"
          >
            Send request
          </button>
          <button
            class="btn"
            type="button"
            :class="{ 'is-on': auto }"
            @click="toggleAuto"
          >
            {{ auto ? "Stop" : "Auto-fire" }}
          </button>
          <button class="btn ip-reset" type="button" @click="reset">Reset</button>
        </div>
        <p v-if="auto" class="ip-autonote mono">
          auto-firing every 450ms — 429s until the window resets
        </p>

        <ul class="ip-log mono">
          <li class="ip-log-head"><span>#</span><span>result</span><span>at</span></li>
          <li v-for="(e, i) in log" :key="e.id" :class="e.ok ? 'ok' : 'block'">
            <span class="ip-log-n">#{{ log.length - i }}</span>
            <span>{{ e.ok ? "ALLOWED" : "429 BLOCKED" }}</span>
            <span class="ip-log-t">{{ e.t }}</span>
          </li>
          <li v-if="!log.length" class="ip-log-empty">
            no requests yet — press Send
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";

/* Mirrors zero's documented fixed-window limiter:
   RATE_LIMIT_MAX requests per RATE_LIMIT_WINDOW seconds,
   then 429 + Retry-After until the window resets. */
const max = 5; // RATE_LIMIT_MAX
const windowSec = 10; // RATE_LIMIT_WINDOW

const used = ref(0);
const windowLeft = ref(windowSec);
const windowKey = ref(0);
const auto = ref(false);
const log = ref<{ id: number; ok: boolean; t: string }[]>([]);

let nextId = 1;
let windowTimer: number | undefined;
let autoTimer: number | undefined;

const blocked = computed(() => used.value >= max);
const statusClass = computed(() => (blocked.value ? "is-block" : "is-ok"));
const statusText = computed(() => (blocked.value ? "429 BLOCKED" : "ALLOWED"));
const statusHint = computed(() =>
  blocked.value
    ? `Retry-After ${Math.ceil(windowLeft.value)}s`
    : `${max - used.value} left this window`,
);

function stamp(): string {
  return new Date().toLocaleTimeString([], { hour12: false });
}

function send() {
  const ok = used.value < max;
  if (ok) used.value++;
  log.value.unshift({ id: nextId++, ok, t: stamp() });
  if (log.value.length > 6) log.value.pop();
}

function toggleAuto() {
  auto.value = !auto.value;
  if (auto.value) autoTimer = window.setInterval(send, 450);
  else if (autoTimer) {
    window.clearInterval(autoTimer);
    autoTimer = undefined;
  }
}

function reset() {
  used.value = 0;
  log.value = [];
}

onMounted(() => {
  windowTimer = window.setInterval(() => {
    windowLeft.value = Math.max(0, windowLeft.value - 0.1);
    if (windowLeft.value <= 0) {
      used.value = 0;
      windowLeft.value = windowSec;
      windowKey.value++; // restart the window bar animation
    }
  }, 100);
});

onUnmounted(() => {
  if (windowTimer) window.clearInterval(windowTimer);
  if (autoTimer) window.clearInterval(autoTimer);
});
</script>
