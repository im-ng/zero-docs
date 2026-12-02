# Interface

`zero` talks to many interchangeable backends: Redis, NATS KV, in-memory, and
SQLite for key-value; local/ftp/sftp for files; Postgres/SQLite for SQL; and
Kafka/MQTT/NATS for pub/sub.

We expose each backend through a **type-erased interface** so your handler code
stays backend-agnostic. The interface is a stable, uniform API. A concrete
implementation backs it, but the caller never names that type.

The framework uses two shapes:

- **Enum-tagged** — a `*anyopaque` pointer plus a `Backend` or `Dialect` enum.
  Each method `switch`es on the tag and casts the pointer to the concrete type.
  `KVStore`, `FileStore`, and `Datasource` use this shape.

- **VTable (fat pointer)** — a `*anyopaque` pointer plus a `*const VTable` of
  function pointers. `PubSub` uses this shape.

```mermaid
classDiagram
    class KVStore {
        +ptr: *anyopaque
        +backend: Backend
        +get()
        +set()
        +delete()
        +exists()
        +expire()
    }
    class FileStore {
        +ptr: *anyopaque
        +backend: Backend
        +get()
        +create()
        +delete()
        +list()
    }
    class Datasource {
        +ptr: *anyopaque
        +dialect: Dialect
        +queryRow()
        +queryRows()
        +exec()
    }
    class PubSub {
        +ptr: *anyopaque
        +vtable: *VTable
        +Publish()
        +subscribe()
    }
```

## Enum-tagged interface: `KVStore`

The handle stores the opaque pointer and the backend tag. `init` wraps any
concrete `*T`. Every method re-casts `ptr` to the right type based on `backend`.

```zig
pub const KVStore = struct {
    ptr: *anyopaque,
    backend: Backend,

    pub fn init(ptr: anytype, backend: Backend) KVStore {
        return .{ .ptr = @ptrCast(@alignCast(ptr)), .backend = backend };
    }

    pub fn get(self: *KVStore, ctx: *Context, key: []const u8) !?[]const u8 {
        return switch (self.backend) {
            .redis => @as(*redis.KVRedis, @ptrCast(@alignCast(self.ptr))).get(ctx, key),
            .nats_kv => @as(*natskv.KVNats, @ptrCast(@alignCast(self.ptr))).get(ctx, key),
            .memory => @as(*memory.KVMemory, @ptrCast(@alignCast(self.ptr))).get(ctx, key),
            .sqlite => @as(*sqlite.KVSQLite, @ptrCast(@alignCast(self.ptr))).get(ctx, key),
        };
    }
    // set / delete / exists / expire follow the same switch + cast pattern
};
```

`KVStore.build(container, backend, opts)` constructs the concrete backend from the
container's configured connections (e.g. it reads `container.redis` for `.redis`, or
`container.Nats.?.js` for `.nats_kv`) and wraps it.

The wrapped handle is stored in `container.kvStores`. The first one you register
becomes the default `ctx.KV`. The Redis client that `zero` auto-registers on
connect also becomes the default.

`FileStore` (backends `local` / `ftp` / `sftp`) and `Datasource` (dialects
`postgres` / `sqlite`) use the identical pattern.

## VTable interface: `PubSub`

Instead of a tag, the handle carries a table of function pointers. Each backend,
MQTT, Kafka, or NATS, supplies a `VTable`. `Publish` and `subscribe` forward to
it after casting `ptr` back to the concrete client.

```zig
pub const Interface = struct {
    ptr: *anyopaque,
    vtable: *const VTable,

    pub const VTable = struct {
        publish: *const fn (*anyopaque, []const u8, []const u8) anyerror!void,
        subscribe: *const fn (*anyopaque, []const u8, *const fn (*Context) anyerror!void) anyerror!void,
    };

    pub fn Publish(self: Interface, subject: []const u8, payload: []const u8) !void {
        return self.vtable.publish(self.ptr, subject, payload);
    }

    pub fn subscribe(self: Interface, subject: []const u8, hook: *const fn (*Context) anyerror!void) !void {
        return self.vtable.subscribe(self.ptr, subject, hook);
    }
};
```

## Unified inbound message

Subscribe hooks receive a backend-agnostic message via a tagged union:

```zig
pub const Message = union(enum) {
    mqtt: *root.mqMessage,
    kafka: *root.kafkaMessage,
    nats: *root.natsMessage,
};
```

In a handler, the connected backend selects the active field:

```zig
fn onMessage(ctx: *Context) !void {
    if (ctx.message) |message| {
        const m = message.nats; // .mqtt / .kafka / .nats depending on backend
        ctx.info(m.payload);
    }
}
```

## Why it matters

The concrete type is erased, so your handler code only ever touches `ctx.KV`,
`ctx.FileStore`, `ctx.SQL` and `ctx.pubsub`.

Swapping a backend, Redis to NATS KV, or Postgres to SQLite, is a
configuration change. You set `PUBSUB_BACKEND`, `DB_DIALECT`, or call
`app.addKVStore(...)`. You don't change handler code.

See [KV Store](/kv-store), [File Store](/file-store), [Using Pubsub](/pubsub) and
[Using Postgres](/rest-handler) for the public-facing APIs built on these
interfaces. The exported names are listed on [Public API](/public-api).

## Extending without a fork

Yes — you can add a datasource, pub/sub backend, KV store, or file store without
forking `zero`. Those four extension points are type-erased, so a new
implementation can be registered at runtime without touching framework source:

| Extension point | Interface | Register via |
|---|---|---|
| SQL datasource | `root.Datasource` (`datasourceInterface.Interface`) | `app.addSQL(name, ds)` or the built-in `DB_*` env wiring |
| Pub/sub backend | `root.PubSub` (`pubsubInterface.Interface`) | `app.addPubSub(name, ps)` or `PUBSUB_BACKEND` |
| KV store | `root.KVStore` (`kvstore.Interface`) | `app.addKVStore(name, backend, opts)` |
| File store | `root.FileStore` (`filestore.Interface`) | `app.addFileStore(name, backend, opts)` |

Implement the interface methods (they take a `*Context` and return `!T` /
`!void`), build a vtable where the interface needs one, and register it. You
never edit `src/app.zig` or `src/context.zig`.

### What is frozen (for now)

- The **interface method signatures** (`Datasource.exec/queryRow/queryRows/begin/commit/rollback`,
  `PubSub.Publish/subscribe`, and so on) are the contract. Changing them is a
  breaking change for every backend and every consumer.
- The **`Context` surface** handlers receive is stable; adding a field is a
  minor-version event.
- Built-in middleware (auth, rate limiter, tracz, websocket) is not pluggable as
  external modules yet — you compose it via `app.*` at startup, you don't drop
  in a `.so`.

### Versioning rule

The four interface structs are part of the [public API](/public-api) and follow
the same semver as `zero` itself: adding, removing, or retyping a method is a
**major** bump and is called out in the [Upgrade policy](/public-api#upgrade-policy). Field additions to the
`*Options` structs are **minor** (non-breaking). Until 1.0, the interface may
still change between minor releases — pin the Zig version and the `zero` commit
you build against.
