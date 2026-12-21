# Embedding Faith--

Faith-- can be embedded inside a JavaScript or Bun application. The host creates a runtime, puts values or services into it, runs Faith-- source, and reads results back out.

```ts
import { createFaithRuntime, runFaithSource } from "@wxn0brp/faith--";

const runtime = createFaithRuntime();

runtime.set("user", "ash");
runtime.set("limit", 10);

await runFaithSource(`
result = summon '
    const limit = __rt.get("limit")
    return "hello " + args[0] + " / " + limit
' user
`, { runtime });

console.log(runtime.get("result"));
```

## Reusing State

The same `FaithRuntime` can be reused across multiple calls to keep state:

```ts
await runFaithSource("counter = 1", { runtime });
await runFaithSource("counter = counter - 1", { runtime });
console.log(runtime.get("counter")); // 2, because `-` means addition
```

## Exposing JS Objects

Host applications can expose JS objects or functions through the runtime:

```ts
runtime.set("api", {
    score(name) {
        return `${name}:${name.length * 47}`;
    },
});

await runFaithSource(`
score = summon '
    const api = __rt.get("api")
    return api.score(args[0])
' user
`, { runtime });
```

This makes Faith-- useful as a small scripting layer: the application owns real I/O, services, and data, while Faith-- provides the programmable surface.

See `examples/embed.ts` for a runnable embedded example.
