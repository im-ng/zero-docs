import { defineConfig } from "vitepress";
import { withMermaid } from "vitepress-plugin-mermaid";

const shared = {
  vite: {
    ssr: {
      noExternal: ["zeroTheme"],
    },
  },
  title: "zero.",
  description:
    "A simple and opinionated microservice web framework written in Zig",
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" }],
    ["link", { rel: "icon", href: "/favicon.ico", sizes: "any" }],
    ["link", { rel: "apple-touch-icon", href: "/apple-touch-icon.png" }],
    ["link", { rel: "stylesheet", href: "/fonts/fonts.css" }],
    ["meta", { name: "theme-color", content: "#f5efe3" }],
    ["meta", { name: "theme-color", content: "#100e0b", media: "(prefers-color-scheme: dark)" }],
    ["script", { id: "zero-theme-boot" },
      "(function(){try{var k='vitepress-theme-appearance';if(!localStorage.getItem(k))localStorage.setItem(k,'light');}catch(e){}})();"],
  ],
  ignoreDeadLinks: true,
  base: "/",
  markdown: {
    code: {
      theme: "github-dark",
    },
  },
  themeConfig: {
    appearance: true,
    title: "   ",
    logo: { light: "/zero-logo-light.svg", dark: "/zero-logo-dark.svg", alt: "zero" },
    socialLinks: [{ icon: "github", link: "https://github.com/im-ng/zero" }],
  },
};

// zig 0.17 (latest) — root locale, served at site root.
const zig017Sidebar = [
  { text: "Home", link: "/" },
  { text: "Getting Started", link: "/started" },
  { text: "Attribution", link: "/attribution" },
  { text: "Feature Parity", link: "/parity" },
  { text: "Release Notes", link: "/release-notes" },
    {
      text: "Begin from zero",
      items: [
        { text: "Installation", link: "/installation", since: "0.17" },
        { text: "Hello world", link: "/hello-zero" },
        { text: "Configs", link: "/configuration" },
        { text: "Logging", link: "/logging" },
        { text: "Dynamic Config", link: "/dynamic-config", since: "0.17" },
        { text: "Observability", link: "/observability" },
        { text: "CLI Apps", link: "/cli" },
        { text: "Zero CLI", link: "/cli-reference" },
        { text: "Kubernetes", link: "/kubernetes" },
        { text: "Build and debug", link: "/build-and-debug" },
      ],
    },
  {
    text: "Built-in solutions",
    items: [
      {
        text: "Using SQL",
        items: [
           { text: "REST handler (Postgres)", link: "/rest-handler" },
          { text: "SQLite", link: "/sqlite" },
          { text: "DuckDB", link: "/duckdb" },
           { text: "ClickHouse", link: "/clickhouse" },
           { text: "MySQL", link: "/mysql" },
         ],
      },
      {
        text: "Using NoSQL",
        items: [
          { text: "Cassandra", link: "/cassandra" },
          { text: "MongoDB", link: "/mongodb" },
          { text: "Couchbase", link: "/couchbase" },
          { text: "ArangoDB", link: "/arangodb" },
        ],
      },
      {
        text: "Using Timeseries",
        items: [
          { text: "InfluxDB", link: "/influxdb"},
          { text: "OpenTSDB", link: "/opentsdb" },
        ]
      },
      {
        text: "Using Search",
        items: [
          { text: "Solr", link: "/solr"},
          { text: "Meilisearch", link: "/meilisearch" },
        ]
      },
      {
        text: "Using Graph",
        items: [
          { text: "Dgraph", link: "/dgraph" },
        ],
      },
      { text: "Using Redis", link: "/caching" },
      { text: "Migrations", link: "/migrations" },
      { text: "Schedule Tasks", link: "/cronz" },
      {
        text: "Using Pubsub",
        items: [
          { text: "PubSub", link: "/pubsub" },
          { text: "Kafka Publisher", link: "/kafka-publisher" },
          { text: "Kafka Subscriber", link: "/kafka-subscriber" },
          { text: "MQ Publisher", link: "/message-queue-publisher" },
          { text: "MQ Subscriber", link: "/message-queue-subscriber" },
          { text: "NATS Publisher", link: "/nats-publisher" },
          { text: "NATS Subscriber", link: "/nats-subscriber" },
          { text: "AWS SQS", link: "/sqs" },
          { text: "GCP Pub/Sub", link: "/gcp-pubsub" },
        ],
      },
      {
        text: "Websockets",
        items: [
          { text: "Websocket", link: "/websocket" },
          { text: "WebSocket Client", link: "/websocket-client" },
        ],
      },
      { text: "Http Services", link: "/http-service" },
      { text: "Authentication", link: "/authentication" },
      { text: "Vault", link: "/vault" },
      { text: "HTMX CRUD", link: "/htmx-crud" },
      { text: "Warmup hooks", link: "/warmup" },
      { text: "Swagger Rendering", link: "/swagger" },
      { text: "GraphQL", link: "/graphql" },
      { text: "Protobuf", link: "/protobuf" },
      { text: "KV Store", link: "/kv-store" },
      { text: "File Store", link: "/file-store" },
      { text: "Supabase", link: "/supabase" },
      { text: "Auto CRUD", link: "/auto-crud" },
      { text: "Rate Limiter", link: "/rate-limiter" },
      { text: "OpenTelemetry", link: "/experimental" },
    ],
  },
      {
        text: "In-depth",
        items: [
          { text: "Architecture", link: "/architecture" },
          { text: "Container", link: "/container" },
          { text: "Context", link: "/context" },
          { text: "Interface", link: "/interface" },
          { text: "Public API", link: "/public-api", since: "0.17" },
          { text: "Error Handling", link: "/error-handling", since: "0.17" },
          { text: "TLS & Reverse Proxy", link: "/tls", since: "0.17" },
          { text: "Testing", link: "/testing" },
          { text: "Benchmark", link: "/benchmark" },
          { text: "Resilience", link: "/resilience" },
          { text: "Roadmap", link: "/timeline" },
          { text: "X-Ray", link: "/x-ray" },
          { text: "Migrating to 0.16", link: "/migrating-0.16" },
        ],
      },
];

// zig 0.16 — frozen snapshot of the 0.5.3 docs, served under /0.16/.
function prefixLinks(items) {
  // `since` marks pages introduced after the 0.16 snapshot. They have no
  // /0.16/ counterpart, so keep them out of the frozen locale's sidebar.
  return items
    .filter((item) => !item.since || item.since === "0.16")
    .map((item) => {
      if (item.link)
        return {
          ...item,
          link: item.link === "/" ? "/0.16/" : "/0.16" + item.link,
        };
      if (item.items) return { ...item, items: prefixLinks(item.items) };
      return item;
    });
}
const zig016Sidebar = prefixLinks(zig017Sidebar);

// zig 0.15.2 — frozen snapshot, served under /0.15.2/.
const zig0152Sidebar = [
  { text: "Home", link: "/0.15.2/" },
  { text: "Getting Started", link: "/0.15.2/started" },
  { text: "Attribution", link: "/0.15.2/attribution" },
  { text: "Feature Parity", link: "/0.15.2/parity" },
  {
    text: "Begin from zero",
    items: [
      { text: "Hello world", link: "/0.15.2/hello-zero" },
      { text: "Configs", link: "/0.15.2/configuration" },
      { text: "Logging", link: "/0.15.2/logging" },
      { text: "Observability", link: "/0.15.2/observability" },
      { text: "PubSub", link: "/0.15.2/pubsub" },
    ],
  },
  {
    text: "Built-in solutions",
    items: [
      { text: "Using Postgres", link: "/0.15.2/rest-handler" },
      { text: "Using Redis", link: "/0.15.2/caching" },
      { text: "Migrations", link: "/0.15.2/migrations" },
      { text: "Schedule Tasks", link: "/0.15.2/cronz" },
      { text: "Kafka Publisher", link: "/0.15.2/kafka-publisher" },
      { text: "Kafka Subscriber", link: "/0.15.2/kafka-subscriber" },
      { text: "MQ Publisher", link: "/0.15.2/message-queue-publisher" },
      { text: "MQ Subscriber", link: "/0.15.2/message-queue-subscriber" },
      { text: "Websockets", link: "/0.15.2/websocket" },
      { text: "Http Services", link: "/0.15.2/http-service" },
      { text: "Authentication", link: "/0.15.2/authentication" },
      { text: "HTMX CRUD", link: "/0.15.2/htmx-crud" },
      { text: "Warmup hooks", link: "/0.15.2/warmup" },
      { text: "Swagger Rendering", link: "/0.15.2/swagger" },
    ],
  },
  {
    text: "In-depth",
    items: [
      { text: "Architecture", link: "/0.15.2/architecture" },
      { text: "Container", link: "/0.15.2/container" },
      { text: "Context", link: "/0.15.2/context" },
      { text: "Roadmap", link: "/0.15.2/timeline" },
      { text: "X-Ray", link: "/0.15.2/x-ray" },
    ],
  },
];

const SITE = "https://zerofmk.in";

function deriveFromHtml(html) {
  if (!html) return "";
  const pMatch = html.match(/<main[^>]*>[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/);
  const src = pMatch ? pMatch[1] : html;
  const noScripts = src.replace(/<script[\s\S]*?<\/script>/gi, " ");
  const noStyle = noScripts.replace(/<style[\s\S]*?<\/style>/gi, " ");
  const text = noStyle.replace(/<[^>]+>/g, " ");
  const decoded = text.replace(/&[a-zA-Z]+;/g, " ").replace(/&#\d+;/g, " ");
  const clean = decoded.replace(/\s+/g, " ").trim();
  if (clean.startsWith("Skip to content") || clean.includes("Main Navigation"))
    return "";
  if (clean.length > 155) return clean.slice(0, 152).trimEnd() + "...";
  return clean;
}

export default withMermaid(
  defineConfig({
    ...shared,
    transformHead: async ({ pageData, head, content }) => {
      // Build a clean, canonical URL: no `.html` suffix, matching the clean URLs
      // used in internal links and in the generated sitemap. Preserve the
      // `/0.15.2` locale prefix so the frozen snapshot isn't merged into root.
      const relRaw = (pageData.filePath || pageData.relativePath || "")
        .replace(/\.md$/, "");
      let rel = "/" + relRaw;
      if (rel.endsWith("/index")) rel = rel.slice(0, -"/index".length);
      if (rel === "") rel = "/";
      if (rel.endsWith(".html")) rel = rel.slice(0, -".html".length);

      const canonical = SITE + rel;

      const setMeta = (name, content) => {
        const i = head.findIndex(
          (h) => h[0] === "meta" && h[1] && h[1].name === name
        );
        if (i >= 0) head[i][1].content = content;
        else head.push(["meta", { name, content }]);
      };
      const setProp = (property, content) => {
        const i = head.findIndex(
          (h) => h[0] === "meta" && h[1] && h[1].property === property
        );
        if (i >= 0) head[i][1].content = content;
        else head.push(["meta", { property, content }]);
      };

      // Frozen historical snapshots — omit from SEO.
      if (rel.startsWith("/0.15.2") || rel.startsWith("/0.16")) {
        setMeta("robots", "noindex");
        return;
      }

      const fmDesc = pageData.frontmatter?.description || pageData.description;
      const desc =
        fmDesc ||
        deriveFromHtml(content) ||
        "A simple and opinionated microservice web framework written in Zig";
      const title = pageData.title || "zero.";

      setMeta("description", desc);
      setProp("og:title", title);
      setProp("og:description", desc);
      setProp("og:type", "website");
      setProp("og:site_name", "zero framework");
      setProp("og:url", canonical);
      setProp("og:image", SITE + "/og-image.jpg");
      setProp("og:image:width", "1200");
      setProp("og:image:height", "630");
      setProp("og:image:type", "image/jpeg");
      setProp("og:image:alt", "zero — a simple, opinionated Zig microservice framework");
      setProp("og:locale", "en_US");
      setMeta("twitter:card", "summary_large_image");
      setMeta("twitter:title", title);
      setMeta("twitter:description", desc);
      setMeta("twitter:image", SITE + "/og-image.jpg");
      setMeta("twitter:image:alt", "zero — a simple, opinionated Zig microservice framework");

      const ci = head.findIndex(
        (h) => h[0] === "link" && h[1] && h[1].rel === "canonical"
      );
      if (ci >= 0) head[ci][1].href = canonical;
      else head.push(["link", { rel: "canonical", href: canonical }]);

      const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebSite",
            name: "zero framework",
            url: SITE,
            potentialAction: {
              "@type": "SearchAction",
              target: SITE + "/?q={search_term_string}",
              "query-input": "required name=search_term_string",
            },
          },
          {
            "@type": "SoftwareApplication",
            name: "zero",
            url: SITE,
            applicationCategory: "DeveloperApplication",
            operatingSystem: "Linux, macOS, Windows",
            sameAs: "https://github.com/im-ng/zero",
          },
        ],
      };
      head.push([
        "script",
        { type: "application/ld+json" },
        JSON.stringify(jsonLd),
      ]);
    },
    transformHtml: async (html) => {
      // Prioritize the LCP hero logo so it isn't queued behind the app bundle.
      return html.replace(
        /(<img\b[^>]*\bsrc=["']\/zero-logo-(?:light|dark)\.svg["'][^>]*>)/gi,
        (tag) =>
          /fetchpriority=/i.test(tag)
            ? tag
            : tag.replace(/^<img/i, '<img fetchpriority="high"')
      );
    },
    locales: {
      root: {
        label: "zig 0.17.0 (latest)",
        lang: "en-US",
        themeConfig: {
          nav: [
            { text: "Home", link: "/" },
            { text: "Getting Started", link: "/started" },
            { text: "Benchmarks", link: "/benchmark" },
            { text: "Examples", link: "/examples" },
            { text: "Community", link: "/community" },
          ],
          sidebar: zig017Sidebar,
        },
      },
      "0.16": {
        label: "zig 0.16.0",
        lang: "en-US",
        themeConfig: {
          nav: [
            { text: "Home", link: "/0.16/" },
            { text: "Getting Started", link: "/0.16/started" },
          ],
          sidebar: zig016Sidebar,
        },
      },
      "0.15.2": {
        label: "zig 0.15.2",
        lang: "en-US",
        themeConfig: {
          nav: [
            { text: "Home", link: "/0.15.2/" },
            { text: "Getting Started", link: "/0.15.2/started" },
          ],
          sidebar: zig0152Sidebar,
        },
      },
    },
  }),
  {
    theme: "base",
    themeVariables: {
      fontFamily: "IBM Plex Sans, sans-serif",
      fontSize: "18px",
      labelFontSize: "18px",
      actorFontSize: "18px",
      messageFontSize: "18px",
      noteFontSize: "17px",
      primaryColor: "#efe6d4",
      primaryTextColor: "#1b1916",
      primaryBorderColor: "#d98324",
      lineColor: "#8a8071",
      secondaryColor: "#e8dcc4",
      tertiaryColor: "#f5efe3",
      background: "transparent",
      mainBkg: "#efe6d4",
      textColor: "#1b1916",
      nodeBorder: "#d98324",
      clusterBkg: "#e8dcc4",
      clusterBorder: "#8a8071",
      edgeLabelBackground: "#f5efe3",
    },
    flowchart: {
      nodeSpacing: 40,
      rankSpacing: 55,
      padding: 14,
    },
    sequence: {
      actorMargin: 60,
      messageMargin: 40,
      diagramMarginX: 24,
      diagramMarginY: 16,
    },
  }
);
