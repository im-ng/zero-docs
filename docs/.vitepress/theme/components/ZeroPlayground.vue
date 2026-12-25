<template>
  <section class="pg" id="playground">
    <div class="container">
      <div class="pg-head">
        <span class="eyebrow">try the config</span>
        <h2>Flip a switch.</h2>
        <p class="pg-sub">
          Everything on the right is driven by the config on the left — the same
          <code>.env</code> that drives a real zero app. Handlers come from your
          code; config decides which backends they can reach.
        </p>
      </div>

      <div class="pg-grid">
        <!-- ── left: .env editor ─────────────────────────── -->
        <div class="pg-env card" :class="{ dirty }">
          <div class="term-bar">
            <span class="dot r"></span><span class="dot y"></span
            ><span class="dot g"></span>
            <span class="term-title mono">configs/.env</span>
          </div>
          <div class="pg-env-body mono">
            <div class="pg-row">
              <span class="pg-key">APP_NAME</span
              ><span class="pg-eq">=</span
              ><input
                v-model="appName"
                class="pg-in"
                spellcheck="false"
                aria-label="APP_NAME"
                @input="dirtyPulse"
              />
            </div>
            <div class="pg-row">
              <span class="pg-key">APP_ENV</span
              ><span class="pg-eq">=</span
              ><span class="pg-val">dev</span>
            </div>
            <div class="pg-row">
              <span class="pg-key">HTTP_PORT</span
              ><span class="pg-eq">=</span
              ><input
                v-model="port"
                class="pg-in"
                inputmode="numeric"
                spellcheck="false"
                aria-label="HTTP_PORT"
                @input="dirtyPulse"
              />
            </div>
            <div class="pg-row">
              <span class="pg-key">LOG_LEVEL</span
              ><span class="pg-eq">=</span
              ><select v-model="logLevel" class="pg-in pg-sel" aria-label="LOG_LEVEL">
                <option value="debug">debug</option>
                <option value="info">info</option>
                <option value="warn">warn</option>
              </select>
            </div>

            <div class="pg-sep"># batteries — opt in via config</div>

            <div class="pg-row" :class="{ off: !sqlite }">
              <span class="pg-key">SQLITE_PATH</span
              ><span class="pg-eq">=</span
              ><span class="pg-val">data.db</span>
              <button
                class="pg-pill"
                type="button"
                :class="{ on: sqlite }"
                :aria-pressed="sqlite"
                @click="toggle('sqlite')"
              >
                {{ sqlite ? "on" : "off" }}
              </button>
            </div>
            <div class="pg-row" :class="{ off: !redis }">
              <span class="pg-key">REDIS_HOST</span
              ><span class="pg-eq">=</span
              ><span class="pg-val">localhost:6379</span>
              <button
                class="pg-pill"
                type="button"
                :class="{ on: redis }"
                :aria-pressed="redis"
                @click="toggle('redis')"
              >
                {{ redis ? "on" : "off" }}
              </button>
            </div>
            <div class="pg-row" :class="{ off: !auth }">
              <span class="pg-key">AUTH_MODE</span
              ><span class="pg-eq">=</span
              ><span class="pg-val">Basic</span>
              <button
                class="pg-pill"
                type="button"
                :class="{ on: auth }"
                :aria-pressed="auth"
                @click="toggle('auth')"
              >
                {{ auth ? "on" : "off" }}
              </button>
            </div>
            <div class="pg-row" :class="{ off: !pubsub }">
              <span class="pg-key">PUBSUB_BACKEND</span
              ><span class="pg-eq">=</span
              ><span class="pg-val">NATS</span>
              <button
                class="pg-pill"
                type="button"
                :class="{ on: pubsub }"
                :aria-pressed="pubsub"
                @click="toggle('pubsub')"
              >
                {{ pubsub ? "on" : "off" }}
              </button>
            </div>
          </div>
          <div class="pg-env-foot mono">
            <span>{{ enabledCount }} of 4 batteries in use</span>
          </div>
        </div>

        <!-- ── right: simulated server ───────────────────── -->
        <div class="pg-server card">
          <div class="term-bar">
            <span class="dot r"></span><span class="dot y"></span
            ><span class="dot g"></span>
            <span class="term-title mono">~/my-app — zero</span>
            <span class="pg-boot mono">boot {{ bootMs }}ms</span>
          </div>

          <pre class="term-body mono pg-log" aria-label="Simulated server boot log"><template
              v-for="(l, i) in lines"
              :key="bootId + '-' + i"
            ><span v-show="i < visible" :class="l.c">{{ l.t }}</span></template><span
              v-show="booting"
              class="dim"
            >…</span></pre>

          <div class="pg-routes" :key="bootId" aria-label="Registered routes">
            <span class="pg-routes-label mono">routes — src/main.zig</span>
            <div class="pg-route-list">
              <span
                v-for="(r, i) in routes"
                :key="r.method + r.path"
                class="pg-route"
                :class="{ dim: !routeOn(r) }"
                :style="{ '--i': i }"
              >
                <b class="mono">{{ r.method }}</b
                ><span class="mono">{{ r.path }}</span>
              </span>
            </div>
            <p class="pg-routes-note mono">
              registered in code — config connects their backends
            </p>
          </div>

          <div class="pg-req">
            <select v-model="routeIdx" class="pg-in pg-sel pg-path mono" aria-label="Route">
              <option v-for="(r, i) in routes" :key="r.method + r.path" :value="i">
                {{ r.method }} {{ r.path }}{{ routeOn(r) ? "" : " (backend off)" }}
              </option>
            </select>
            <span class="pg-url mono" v-if="routes[routeIdx]">{{ url }}</span>
            <button
              class="btn btn-accent pg-send"
              type="button"
              :class="{ dirty }"
              @click="send"
            >
              Send
            </button>
          </div>
          <div v-if="auth" class="pg-bearer">
            <button
              class="pg-pill"
              type="button"
              :class="{ on: bearer }"
              :aria-pressed="bearer"
              @click="bearer = !bearer"
            >
              {{ bearer ? "Auth ✓" : "Auth ✗" }}
            </button>
            <span class="pg-bearer-hint mono">AUTH_MODE=Basic — try both</span>
          </div>

          <transition name="pg-res">
            <div v-if="response" class="pg-res" :key="resId">
              <div class="pg-res-head">
                <span class="pg-status mono" :class="response.cls">{{
                  response.status
                }}</span>
                <span v-if="response.headers.length" class="pg-headers mono">
                  <span v-for="h in response.headers" :key="h" class="pg-h">{{ h }}</span>
                </span>
              </div>
              <pre class="pg-json mono" v-html="response.body"></pre>
            </div>
          </transition>

          <img
            v-if="allOn"
            src="/zero-logo-dark.svg"
            alt=""
            class="pg-mascot"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from "vue";

/* ── config model ─────────────────────────────────────────── */
const appName = ref("hello");
const port = ref("8080");
const logLevel = ref<"debug" | "info" | "warn">("info");
const sqlite = ref(true);
const redis = ref(true);
const auth = ref(false);
const pubsub = ref(false);
const bearer = ref(false);

const dirty = ref(false);
let dirtyTimer: number | undefined;
function dirtyPulse() {
  dirty.value = true;
  window.clearTimeout(dirtyTimer);
  dirtyTimer = window.setTimeout(() => (dirty.value = false), 350);
}

function toggle(k: "sqlite" | "redis" | "auth" | "pubsub") {
  if (k === "sqlite") sqlite.value = !sqlite.value;
  else if (k === "redis") redis.value = !redis.value;
  else if (k === "auth") auth.value = !auth.value;
  else pubsub.value = !pubsub.value;
  if (k === "auth" && !auth.value) bearer.value = false;
}

const enabledCount = computed(
  () => [sqlite.value, redis.value, auth.value, pubsub.value].filter(Boolean).length,
);
const allOn = computed(() => enabledCount.value === 4);

const name = computed(() => appName.value.trim() || "zero");

/* ── simulated boot ───────────────────────────────────────── */
interface Line {
  t: string;
  c: string;
}

const lines = ref<Line[]>([]);
const visible = ref(0);
const bootId = ref(0);
const booting = ref(false);

const bootMs = computed(
  () => 84 + enabledCount.value * 12 + (logLevel.value === "debug" ? 6 : 0),
);

const reduce = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function buildLines(): Line[] {
  const l: Line[] = [
    { t: "$ ", c: "p" },
    { t: "zig build run\n", c: "c" },
    { t: "INFO ", c: "live" },
    { t: "Loaded config from file: ./configs/.env\n", c: "c" },
    { t: "INFO ", c: "live" },
    {
      t: `APP_NAME=${name.value} · APP_ENV=dev · LOG_LEVEL=${logLevel.value}\n`,
      c: "c",
    },
  ];
  if (logLevel.value === "debug")
    l.push({
      t: `DEBUG resolved keys: 4 + ${enabledCount.value} feature\n`,
      c: "dim",
    });
  l.push({ t: "INFO ", c: "live" });
  l.push({ t: `Starting server on port: ${port.value}\n`, c: "c" });
  if (sqlite.value) {
    l.push({ t: "INFO ", c: "live" });
    l.push({ t: "sqlite connected → data.db (SQLITE_CREATE=true)\n", c: "c" });
  }
  if (redis.value) {
    l.push({ t: "INFO ", c: "live" });
    l.push({ t: "redis cache ready → localhost:6379\n", c: "c" });
  }
  if (auth.value) {
    l.push({ t: "INFO ", c: "live" });
    l.push({ t: "auth enabled → AUTH_MODE=Basic\n", c: "c" });
  }
  if (pubsub.value) {
    l.push({ t: "INFO ", c: "live" });
    l.push({ t: "pubsub ready → nats://localhost:4222\n", c: "c" });
  }
  l.push({ t: "INFO ", c: "live" });
  l.push({ t: "/metrics live\n", c: "c" });
  l.push({ t: "INFO ", c: "live" });
  l.push({ t: `ready in ${bootMs.value}ms · routes: ${routes.value.length}\n`, c: "ok" });
  return l;
}

let revealTimer: number | undefined;
let rebootTimer: number | undefined;

function reboot() {
  bootId.value++;
  booting.value = true;
  lines.value = buildLines();
  response.value = null;
  cacheHit = false;
  if (reduce()) {
    visible.value = lines.value.length;
    booting.value = false;
    return;
  }
  visible.value = 0;
  window.clearInterval(revealTimer);
  revealTimer = window.setInterval(() => {
    if (visible.value < lines.value.length) visible.value++;
    else {
      window.clearInterval(revealTimer);
      booting.value = false;
    }
  }, 110);
}

watch(
  [appName, port, logLevel, sqlite, redis, auth, pubsub],
  () => {
    window.clearTimeout(rebootTimer);
    window.clearTimeout(revealTimer);
    lines.value = [];
    visible.value = 0;
    booting.value = true;
    rebootTimer = window.setTimeout(reboot, 380);
  },
);

onMounted(() => {
  reboot();
});

onUnmounted(() => {
  window.clearTimeout(rebootTimer);
  window.clearInterval(revealTimer);
  window.clearTimeout(dirtyTimer);
});

/* ── routes + request previewer ───────────────────────────── */
/* Routes are registered in code (src/main.zig); config decides
   whether the backend behind a route is connected. */
interface Route {
  method: string;
  path: string;
  needs?: "sqlite" | "redis" | "pubsub";
  key?: string;
}
const routes = computed<Route[]>(() => [
  { method: "GET", path: "/json" },
  { method: "GET", path: "/api/users", needs: "sqlite", key: "SQLITE_PATH" },
  { method: "GET", path: "/cache/:key", needs: "redis", key: "REDIS_HOST" },
  { method: "POST", path: "/events", needs: "pubsub", key: "PUBSUB_BACKEND" },
]);

function routeOn(r: Route): boolean {
  if (!r.needs) return true;
  if (r.needs === "sqlite") return sqlite.value;
  if (r.needs === "redis") return redis.value;
  return pubsub.value;
}

const routeIdx = ref(0);
watch(routes, (r) => {
  if (routeIdx.value >= r.length) routeIdx.value = 0;
});

const url = computed(() => {
  const r = routes.value[routeIdx.value];
  return r ? `localhost:${port.value}${r.path}` : "";
});

/* cache simulation: MISS then HIT per route, reset on reboot */
let cacheHit = false;

interface Response {
  status: string;
  cls: string;
  headers: string[];
  body: string;
}
const response = ref<Response | null>(null);
const resId = ref(0);

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function colorJson(s: string): string {
  return esc(s)
    .replace(/"([^"]+)":/g, '<span class="k">"$1"</span>:')
    .replace(/: ?"([^"]*)"/g, ': <span class="s">"$1"</span>')
    .replace(/: ?(-?\d+(?:\.\d+)?)/g, ': <span class="n">$1</span>')
    .replace(/: ?(true|false|null)/g, ': <span class="b">$1</span>');
}

function send() {
  const p = parseInt(port.value, 10);
  if (!p || p < 1 || p > 65535) {
    response.value = {
      status: "ERR_CONNECTION_REFUSED",
      cls: "err",
      headers: [],
      body: colorJson('{"hint":"is HTTP_PORT right?"}'),
    };
    resId.value++;
    return;
  }
  const r = routes.value[routeIdx.value];
  if (!r) return;

  if (r.needs && !routeOn(r)) {
    response.value = {
      status: "500 Internal Server Error",
      cls: "err",
      headers: [],
      body: colorJson(`{"error":"${r.key} not set"}`),
    };
    resId.value++;
    return;
  }

  if (auth.value && !bearer.value) {
    response.value = {
      status: "401 Unauthorized",
      cls: "err",
      headers: ["WWW-Authenticate: Basic"],
      body: colorJson('{"error":"unauthorized"}'),
    };
    resId.value++;
    return;
  }

  let headers: string[] = [];
  let body = "";
  if (r.path === "/json") {
    body = colorJson(`{"msg":"hello ${name.value}!"}`);
  } else if (r.path === "/api/users") {
    headers = ["X-DB: sqlite"];
    body = colorJson(
      '{"users":[{"id":1,"name":"ada"},{"id":2,"name":"grace"},{"id":3,"name":"linus"}]}',
    );
  } else if (r.path === "/cache/:key") {
    headers = [`X-Cache: ${cacheHit ? "HIT" : "MISS"}`];
    body = colorJson('{"key":"latest","value":"…from redis"}');
    cacheHit = !cacheHit;
  } else if (r.path === "/events") {
    headers = ["X-PubSub: NATS"];
    body = colorJson('{"accepted":true,"subscribers":3}');
  }
  response.value = {
    status: "200 OK",
    cls: "ok",
    headers,
    body,
  };
  resId.value++;
}
</script>
