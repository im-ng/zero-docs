<template>
  <section class="cv" id="variants">
    <div class="container cv-grid">
      <div class="cv-copy">
        <span class="eyebrow">one feature, many shapes</span>
        <h2>Same endpoint, your way.</h2>
        <p class="cv-sub">
          Zero keeps the surface small. Write the endpoint as a handler, boot it
          with a few lines of config, and call it with a single curl — no
          framework magic in between.
        </p>
        <ul class="cv-points">
          <li><b>Handler</b> — full control in Zig</li>
          <li><b>Config</b> — boots the app; batteries are opt-in</li>
          <li><b>Client</b> — it's just HTTP</li>
        </ul>
      </div>

      <div class="cv-window card">
        <div class="cv-tabs" role="tablist" aria-label="Code style">
          <button
            v-for="(v, i) in variants"
            :key="v.label"
            class="cv-tab"
            :class="{ active: i === active }"
            role="tab"
            :aria-selected="i === active"
            type="button"
            @click="active = i"
          >
            {{ v.label }}
          </button>
        </div>
        <div class="term-bar">
          <span class="dot r"></span><span class="dot y"></span
          ><span class="dot g"></span>
          <span class="term-title mono">{{ variants[active].file }}</span>
        </div>
        <transition name="cv-fade" mode="out-in">
          <div class="cv-body" :key="active" v-html="rendered"></div>
        </transition>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from "vue";

interface Variant {
  label: string;
  file: string;
  lang: string;
  code: string;
}

const variants: Variant[] = [
  {
    label: "Handler",
    file: "src/main.zig",
    lang: "zig",
    code: `const std = @import("std");
const zero = @import("zero");
const App = zero.App;

pub fn main(init: std.process.Init) !void {
    var arena = std.heap.ArenaAllocator.init(std.heap.page_allocator);
    defer arena.deinit();
    const app = try App.new(arena.allocator(), init.io, init.environ_map);
    try app.get("/json", jsonResponse);
    try app.run();
}

fn jsonResponse(ctx: *zero.Context) !void {
    try ctx.json(.{ .msg = "hello zero!" });
}`,
  },
  {
    label: "Config",
    file: "configs/.env",
    lang: "ini",
    code: `# Only what a zero app needs to boot
APP_NAME=hello
HTTP_PORT=8080
LOG_LEVEL=info

# DB, cache, auth, pubsub — opt in the same way
SQLITE_PATH=data.db`,
  },
  {
    label: "Client",
    file: "shell",
    lang: "bash",
    code: `# Hit the running server from anywhere
curl localhost:8080/json

# => {"msg":"hello zero!"}

# Or from Zig, Go, Python, a browser — it's just HTTP
fetch("http://localhost:8080/json")`,
  },
];

const active = ref(0);
const rendered = ref("");

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// Fallback (plain) highlighting, replaced once shiki loads.
const htmls: string[] = variants.map(
  (v) => `<pre class="code-pre"><code>${escapeHtml(v.code)}</code></pre>`,
);

let hlPromise: Promise<import("shiki").Highlighter> | null = null;
function getHl(): Promise<import("shiki").Highlighter> {
  if (!hlPromise) {
    hlPromise = import("shiki").then(({ createHighlighter }) =>
      createHighlighter({
        themes: ["github-dark"],
        langs: ["zig", "ini", "bash"],
      }),
    );
  }
  return hlPromise;
}

async function highlightAll() {
  try {
    const hl = await getHl();
    for (let i = 0; i < variants.length; i++) {
      try {
        htmls[i] = hl.codeToHtml(variants[i].code, {
          lang: variants[i].lang,
          theme: "github-dark",
        });
      } catch {
        /* keep escaped fallback */
      }
    }
  } catch {
    /* keep escaped fallback */
  }
  rendered.value = htmls[active.value];
}

onMounted(() => {
  rendered.value = htmls[active.value];
  highlightAll().catch(() => {});
});

watch(active, (i) => {
  rendered.value = htmls[i];
});
</script>
