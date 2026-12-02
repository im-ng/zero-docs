# Container

`container` is the central dependency-injection mechanism that your app creates. It holds references to every resource: configurations, auth keys, data sources, logging, metrics, and external HTTP services.

## Overview

```mermaid
flowchart TB
    App["zero.App"] --> Container["container — shared resources"]

    subgraph core["Core"]
        direction TB
        cfg["config · log · metricz · otel"]
        alloc["allocator · io · bootstrap"]
        identity["authProvider · rbac"]
    end

    subgraph data["Datasources"]
        direction TB
        sql["datasource · SQL · MySQL · SQLite · DuckDB · DuckGres · ClickHouse"]
        special["NoSQL · Timeseries · Search · Graph"]
    end

    subgraph stores["Caches & stores"]
        direction TB
        redis["redis · rdz"]
        kv["kvStores · defaultKV"]
        files["fileStores · defaultFileStore · staticMounts"]
    end

    subgraph pubsub["Pub/Sub"]
        direction TB
        brokers["pubSub · mqtt · Kafka · Nats · Redis · Sqs · Gcp"]
        named["pubSubBackends (named)"]
    end

    subgraph outbound["Outbound"]
        direction TB
        svc["services — HTTP clients"]
        ws["wsClients — websocket clients"]
    end

    subgraph ops["Operations"]
        direction TB
        health["healthChecks · started"]
        outbox["outbox_options"]
    end

    Container --> core
    Container --> data
    Container --> stores
    Container --> pubsub
    Container --> outbound
    Container --> ops
```

## Access Workflow

The `context` holds a reference to the `container`. Through it, the context reaches every resource and runs the operations each incoming request needs.

```mermaid
sequenceDiagram
    participant Handler
    participant Ctx as zero.Context
    participant Container
    participant Backend as Backend (SQL / KV / PubSub)

    Handler->>Ctx: ctx.SQL / ctx.KV / ctx.GetSQL(name)
    Ctx->>Container: resolve default or named handle
    Container-->>Ctx: datasource / store handle
    Ctx->>Backend: exec / query / set / publish
    Backend-->>Ctx: results
    Ctx-->>Handler: value or error
```

`pubSub` covers Kafka, MQTT, NATS, Redis, AWS SQS and GCP Pub/Sub. `KVStore`
(Redis / NATS KV / memory / SQLite) and `FileStore` (local / S3 / GCS / Supabase
Storage; FTP and SFTP are deferred) are the unified key-value and blob backends.
Register them with `app.addKVStore(...)` and `app.addFileStore(...)` (see
[KV Store](/kv-store) and [File Store](/file-store)).

## Health checks

The `container` aggregates component health behind two well-known endpoints:

- `GET /.well-known/health`: returns the aggregated status as JSON
  (`{ "<name>": "up" }`). If any check fails the response body reports the failing
  component as `down` and the endpoint returns a non-200 status.

- `GET /.well-known/live`: liveness probe, always returns `200` (the process is up).

Two probes are registered **automatically** when the corresponding datasource is
configured:

- `sql`: acquires and releases a pooled connection (Postgres); SQLite is reported
  healthy once loaded.
- `redis`: a `PING` round-trip.

Register your own check with `app.addHealthCheck`:

```zig [src/main.zig]
try app.addHealthCheck("my-dep", myDepCheck);

fn myDepCheck(c: *zero.container) anyerror!void {
    // return normally when healthy; any error marks the component "down"
    if (!try c.myDep.ping()) return error.Unhealthy;
}
```

The handler receives the `*container`, so it can reach any registered resource
(`c.SQL`, `c.redis`, `c.pubSub`, `c.kvStores`, …) to validate it.

From 0.5.4, a background thread runs these checks and publishes a snapshot. The
health endpoint reads the last published result instead of probing on every
request. `HEALTH_SNAPSHOT_REFRESH_MS` sets the interval (default `5000`). Set it
to `0` to probe inline again. A hung check stays `down` without blocking the
other checks.

The Redis probe also heals the shared connection: a failed `PING` triggers one
reconnect before the component is marked down. The KV store and the Redis-backed
rate limiter share that connection, so they recover with it.

At shutdown, the signal handler only sets a flag. The main thread then stops
accepting requests, stops cron jobs, and drains in-flight requests for up to
`SHUTDOWN_DRAIN_TIMEOUT_MS` (default `10000`).
