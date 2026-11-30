# Kubernetes

This guide shows how to run a `zero` app on Kubernetes.

The framework ships a production-oriented Helm chart called **Bee**.

You'll find the chart in the [`helm/`](https://github.com/im-ng/zero/tree/main/helm) directory. Check `Chart.yaml` and `values.yaml` for the current chart and app versions.

You containerize your app once and push the image. Then you drive the whole deployment from `values.yaml`: config, secrets, probes, ingress, autoscaling, and observability.

Object names come from `app.name` or `nameOverride`. There's no Helm release prefix. A release named `zero` produces objects literally named `payment`: payment-deployment, payment-service and so on.

## Prerequisites

- A Kubernetes cluster and `kubectl` configured against it.
- Helm 3 (`helm version --short`).
- A built container image of your `zero` app in a registry you can pull from (see
  [Containerize the app](#containerize-the-app-podman) below).
- (Optional) Prometheus: either the Prometheus Operator (for `ServiceMonitor`) or a
  standalone Prometheus (for the alerts ConfigMap).

## Containerize the app (Podman)

The framework provides a multi-stage
[`Dockerfile.multi-stage`](https://github.com/im-ng/zero/tree/main/examples/zero-basic/Dockerfile.multi-stage)
in `examples/zero-basic/`.

It builds natively for **musl** on Alpine. It bundles the Alpine-specific
`librdkafka` and `libduckdb.so` and ships a minimal image. The Dockerfile pins
its own Zig version, so check it before you build against the 0.17 line.

> Build from the **framework repo root** or copy multi-stage dockerfile as necessary.
> The Dockerfile `COPY`s `build.zig`, `src`, `examples/zero-basic`, and
> `examples/zero-basic/libs/`. The build context must be `.`.

```bash
# 1. Build the image (run from the zero repo root)
podman build -f examples/zero-basic/Dockerfile.multi-stage -t gitea.pi/ng/zero-basic:v1.0 .

# 2. Push to your registry
podman push gitea.pi/ng/zero-basic:v1.0

# 3. Run it locally to sanity-check
podman run --rm -it --name zero-basic --security-opt seccomp=unconfined \
  -v "${PWD}/configs:/app/configs:rw" "gitea.pi/ng/zero-basic:v1.0"
```

Replace `gitea.pi/ng/zero-basic:v1.0` with your own registry/repo/tag.

Copy `Dockerfile.multi-stage` into your own app repo, then start building the image.

### Runtime layout

The runtime image expects:

| Path           | Purpose                                                             |
| -------------- | ------------------------------------------------------------------- |
| `/app/basic`   | The compiled `zero` binary (entrypoint).                            |
| `/app/configs` | Loaded as `./configs/.env` at startup. Mount your config dir here. |
| `/app/static`  | Static files served by the app.                                     |
| `/app/data`    | Local data (e.g. SQLite files, file-store).                         |

The app uses an **io-threaded HTTP server**. It issues syscalls that the default Docker seccomp profile blocks. That's why we pass `--security-opt seccomp=unconfined` to `podman run`.

In Kubernetes, the chart's `securityContext` and `podSecurityContext` values cover this. You normally don't need a custom seccomp profile.

### Port note

The `zero-basic` example listens on **`8080`**. The chart defaults `app.port` to `8080`. When you deploy with the chart, set `app.port` (and the container's `HTTP_PORT`) to match the port your image actually listens on.

## Quickstart (Helm)

```bash
# Render manifests (dry-run) into a file
helm template my-release . -f values-override.yaml > manifest.yaml

# Deploy directly
helm upgrade --install my-release . -f values-override.yaml

# Or render + apply
helm template my-release . -f values-override.yaml | kubectl apply -f -
```

Point the chart at the image you pushed above:

```yaml
# values-override.yaml
app:
  name: zero-basic
image:
  registry: gitea.pi/ng
  repository: zero-basic
  tag: v1.0
```

## Values reference

| Key                       | Type   | Default               | Description                                           |
| ------------------------- | ------ | --------------------- | ----------------------------------------------------- |
| `namespace`               | string | `default`             | Namespace for all generated objects                   |
| `app.name`                | string | `zero-app`            | App name (object names, labels, image repo fallback)  |
| `app.version`             | string | `1.0.0`               | App version (also chart `appVersion`)                 |
| `app.logLevel`            | string | `INFO`                | Zero log level (DEBUG/INFO/WARN/ERROR)                |
| `app.logFormat`           | string | `json`                | Log format: `text` or `json` (structured)             |
| `app.logTimezone`         | string | `UTC`                 | Log tz: `local` or IANA tz (e.g. `Asia/Kolkata`)      |
| `app.authMode`            | string | `""`                  | Inbound auth: `""` / `Basic` / `APIKey` / `OAuth`     |
| `app.healthPath`          | string | `/.well-known/health` | Liveness/readiness/startup probe path                 |
| `app.metricsPath`         | string | `/metrics`            | Prometheus metrics scrape path                        |
| `app.port`                | int    | `8000`                | HTTP container port                                   |
| `app.metricsPort`         | int    | `2121`                | Metrics container port                                |
| `image.registry`          | string | `registry.pi`         | Image registry                                        |
| `image.repository`        | string | `""`                  | Image repo (falls back to `app.name`)                 |
| `image.tag`               | string | `""`                  | Image tag (falls back to `app.version`)               |
| `image.pullPolicy`        | string | `IfNotPresent`        | Image pull policy                                     |
| `replicaCount`            | int    | `1`                   | Number of replicas                                    |
| `strategy.type`           | string | `RollingUpdate`       | Deployment strategy                                   |
| `env`                     | map    | `{}`                  | Plain env vars (key: value)                           |
| `secretEnv`               | list   | `[]`                  | Individual env vars from Secret keys                  |
| `configMapEnv`            | list   | `[]`                  | Individual env vars from ConfigMap keys               |
| `envFromSecrets`          | list   | `[]`                  | Bulk-load all keys from Secrets                       |
| `envFromConfigMaps`       | list   | `[]`                  | Bulk-load all keys from ConfigMaps                    |
| `configMap`               | map    | `{}`                  | Create and embed a ConfigMap (`<name>-cm`)            |
| `secret`                  | map    | `{}`                  | Create and embed a Secret (`<name>-secret`)           |
| `volumeMounts`            | list   | `[]`                  | Container volume mounts                               |
| `volumes`                 | list   | `[]`                  | Pod-level volumes                                     |
| `resources`               | map    | (see `values.yaml`)   | Resource requests/limits                              |
| `service.type`            | string | `ClusterIP`           | Service type                                          |
| `service.annotations`     | map    | `{}`                  | Service annotations                                   |
| `service.labels`          | map    | `{}`                  | Additional service labels                             |
| `ingress.enabled`         | bool   | `false`               | Enable ingress                                        |
| `ingress.host`            | string | `gofr-app.local`      | Ingress hostname                                      |
| `ingress.tls.enabled`     | bool   | `false`               | Enable TLS                                            |
| `ingress.tls.secretName`  | string | `""`                  | TLS secret name                                       |
| `podLabels`               | map    | `{}`                  | Additional pod labels                                 |
| `podAnnotations`          | map    | `{}`                  | Pod annotations                                       |
| `securityContext`         | map    | `{}`                  | Container security context                            |
| `podSecurityContext`      | map    | `{}`                  | Pod security context                                  |
| `serviceAccount.create`   | bool   | `true`                | Create service account                                |
| `nodeAffinity.required`   | string | `""`                  | Required worker node label                            |
| `nodeAffinity.preferred`  | string | `""`                  | Preferred worker node label                           |
| `serviceMonitor.enabled`  | bool   | `false`               | Enable Prometheus ServiceMonitor                      |
| `serviceMonitor.interval` | string | `15s`                 | Scrape interval                                       |
| `alerts.enabled`          | bool   | `false`               | Render alert rule ConfigMap for standalone Prometheus |
| `alerts.namespace`        | string | `monitoring`          | Namespace for the rule ConfigMap                      |
| `alerts.groups`           | list   | `[]`                  | Alert rule groups                                     |
| `autoscaling.enabled`     | bool   | `false`               | Enable HPA                                            |

## Environment variable injection

Three mechanisms, applied in order (`env` overrides `envFrom`):

### 1. Bulk-load (`envFrom`)

Embedded `configMap` and `secret` are named from `nameOverride` and auto-loaded. You don't repeat any names manually:

```yaml
nameOverride: zero

configMap:
  enabled: true
  data:
    HTTP_PORT: "8000"
    LOG_LEVEL: "INFO"

secret:
  enabled: true
  stringData:
    client_id: "..."
```

This renders

```yaml
envFrom:
  - configMapRef: { name: zero-cm }
  - secretRef: { name: zero-secret }
```

External ConfigMaps/Secrets can still be bulk-loaded by name:

```yaml
envFromSecrets:
  - name: db-credentials
envFromConfigMaps:
  - name: shared-config
```

### 2. Individual key-value (`env`)

```yaml
env:
  APP_NAME: zero
  LOG_LEVEL: DEBUG
```

### 3. Individual secret/configmap key references

```yaml
secretEnv:
  - name: DHAN_CLIENT_ID
    secretName: dhan-client-id
    key: client_id
```

## Embed ConfigMaps and Secrets

Names come from `nameOverride` (`<nameOverride>-cm`, `<nameOverride>-secret`). There's a single source of truth:

```yaml
nameOverride: zero

configMap:
  enabled: true
  data:
    HTTP_PORT: "8000"
    LOG_LEVEL: "INFO"

secret:
  enabled: true
  type: Opaque
  stringData:
    client_id: your-dhan-client-id
    access_token: your-dhan-access-token
```

Each becomes a `ConfigMap` or `Secret` manifest. Its keys load into the container automatically via `envFrom`.

## Attach an existing PVC

```yaml
volumeMounts:
  - name: zero-storage
    mountPath: /app/data

volumes:
  - name: zero-storage
    persistentVolumeClaim:
      claimName: zero-local-pvc
```

## Ingress

```yaml
ingress:
  enabled: true
  host: zero.pi
  tls:
    enabled: true
    secretName: zero.crt
```

## Observability

### ServiceMonitor (Prometheus Operator)

```yaml
serviceMonitor:
  enabled: true
  interval: 15s
  labels:
    app: zero
    team: zero
```

The scrape path falls back to `app.metricsPath` (default `/metrics`) when `serviceMonitor.path` is empty.

### Alerts (standalone Prometheus)

It renders a `v1 ConfigMap` named `prometheus-rules-<app>` in `monitoring`. It's not a `PrometheusRule` CR. This cluster runs standalone Prometheus, not the operator.

Mount it as a volume in your Prometheus deployment:

```yaml
alerts:
  enabled: true
  namespace: monitoring
  labels:
    app: zero
  groups:
    - name: zero
      rules:
        - alert: zeroDown
          expr: up{job="zero"} == 0
          for: 5m
          labels:
            severity: critical
          annotations:
            summary: "zero service is down"
```

## Autoscaling (HPA)

```yaml
autoscaling:
  enabled: true
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
```

## Node affinity

For k3s clusters with labeled workers:

```yaml
nodeAffinity:
  required: south # required node label worker=south
  preferred: north # preferred node label worker=north
```

## Health, metrics & probes

`zero` serves its health endpoint at **`/.well-known/health`** instead of `/health`. From 0.5.4 the checks run on a background thread and the endpoint reads the last published snapshot.

The chart hardcodes that default in `app.healthPath`. It wires the path into the `livenessProbe`, `readinessProbe`, and `startupProbe`.

The startup probe tolerates slow boots, like DB migrations.

Metrics are scraped from `app.metricsPort` at `app.metricsPath` (default `/metrics`).

## Resource sizing (zero 0.5.0+)

The chart's default requests are `cpu: 100m / memory: 64Mi` (limits `200m / 128Mi`). Scale requests up if you enable large SQLite/S3 workloads.

```yaml
# -- Resource sizing for zero 0.5.0 steady-state RSS (~16-65MiB)
resources:
  requests:
    cpu: 100m
    memory: 64Mi
  limits:
    cpu: 200m
    memory: 128Mi
```

## Service discovery

`zero` has no built-in service registry. Inside Kubernetes you get discovery for
free from cluster DNS, so you usually don't need Consul/etcd.

### Cluster DNS + `addHttpService` (most common)

Kubernetes publishes every `Service` as `<name>.<namespace>.svc.cluster.local`.
`addHttpService` resolves hostnames at connect time, so pointing an outbound
service at that name is enough:

```zig
app.addHttpService("orders", "http://orders.sales.svc.cluster.local:8080", .{});
```

Configure, don't hardcode, via `SERVICE_<NAME>_*`. `SERVICE_ORDERS_BASE_URL` is
read by `zero`'s client-from-env resolution and overrides the address passed to
`addHttpService`, so the same image runs in dev and in the cluster:

```bash
SERVICE_ORDERS_BASE_URL=http://orders.sales.svc.cluster.local:8080
SERVICE_ORDERS_AUTH_MODE=ApiKey
SERVICE_ORDERS_API_KEY=*****
```

### Pod-level discovery (headless Service)

For sharding or leader election, use a headless `Service` (`clusterIP: None`):
its DNS name returns pod IPs directly. Resolve the records with `std.Io.net` and
register one client per pod via `addHttpService("<name>-<pod>", url, opts)`.

### External registry (when you actually need it)

Reach for Consul/etcd/Nacos only when services live outside the cluster, you
need health-weighted client-side balancing that a Kubernetes Service doesn't
give you, or discovery that changes faster than DNS TTLs. Run the registry
client in `onStartup`, resolve endpoints, then call `addHttpService` per
instance. The `SERVICE_*` env model still supplies auth and circuit-breaker
settings; only the base URL comes from the registry. See
[Http Service](/http-service).

::: tip Checklist
- Service FQDN reachable from the pod (drop the suffix in the same namespace).
- `SERVICE_*_BASE_URL` set per environment; no literal cluster names in code.
- Circuit breaker on (`SERVICE_*_CB_FAILURE_THRESHOLD`) so a bad backend trips
  fast instead of hanging the caller.
- Readiness probe healthy before traffic — `zero` serves `/.well-known/health`.
:::

## Zero config reference

All keys exposed through the chart's `env` and `configMap` mirror the framework's
[Configuration](/configuration):

- Logging:
  - `LOG_FORMAT` (`text`/`json`)
  - `ZERO_LOG_TIMEZONE`
- HTTP/runtime:
  - `ZERO_REQUEST_TIMEOUT_MS`
  - `INBOUND_MAX_CONCURRENT`
  - `ZERO_HTTP_LARGE_BUFFER_*`.
- Inbound rate limiting:
  - `RATE_LIMIT_*`.
- Datasources:
  - `DB_*`,
  - `REDIS_*`,
  - `CASSANDRA_*`,
  - `S3_*`
  - `FILE_STORE_*`.
- Outbound service clients:
  - `SERVICE_<NAME>_*`.

## Full example

See [`values-override.yaml`](https://github.com/im-ng/zero/tree/main/helm/values-override.yaml)
for the `zero` example. See
[`values-zero-0.5.yaml`](https://github.com/im-ng/zero/tree/main/helm/values-zero-0.5.yaml)
for a full example that uses the new configuration surface:
`RATE_LIMIT_*`, `ZERO_HTTP_LARGE_BUFFER_*`, `S3_*`, `SQLITE_*`, `SERVICE_<NAME>_*`, JSON
logging, inbound auth, circuit breaker, and more.
