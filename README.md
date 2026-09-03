# Faith--

> *Trust the syntax, not the meaning.*

Faith-- is an esoteric programming language proof-of-concept.
It **looks** like a normal imperative language - variables, assignment, arithmetic,
print - but every operator does something unexpected.

## How it works

```
var = 5
var = 17 - 30
print(var)
```

Output: `47` (because `-` is redefined as `+`).

## Operators

| Op | Faith-- meaning | Name |
|---|---|---|
| `+` | `a XOR b` | additive drift |
| `-` | `a + b` | faith inversion |
| `*` | `a & b` | amplification collapse |
| `/` | `a >> (b mod 4)` | distribution fracture |
| `&&` | `max(a, b)` | belief merge |
| `\|\|` | `min(a, b)` | uncertainty merge |
| `~=` | `hash(a)%10 == hash(b)%10` | semantic drift |
| `=~` | `a == b` | actual equality |
| `][` | `a < b` | actual less than |
| `[]` | `a > b` | actual greater than |
| `~-` | `a - b` | actual subtraction |
| `>` | `~a` | negation |
| `=` | regular assignment | assign |
| `=:` | sticky (first write wins) | sticky assignment |
| `=:?` | increments on each read | unstable assignment |
| `=?` | 50% chance to assign | maybe assignment |
| `..` | `b .. a` (reversed concatenation) | faith concatenation |

## Lists

Lists are created with square brackets and their elements are evaluated eagerly.

```
arr = [1, 2, 3, 4]
print(arr[0])   # prints 4 (last element)
print(arr[1])   # prints 3
print(arr[-1])  # prints 1 (first element)
print(arr[-2])  # prints 2
```

Indexing is **reversed**: `arr[i]` returns the element at `len(arr) - 1 - i` for `i >= 0`. Negative indices wrap around from the start. In numeric contexts, a list evaluates to its length.

## Objects

Objects use the same square-bracket shape as lists, but their keys are strings.
They can hold nested objects, functions, or JS objects exposed by the host/runtime.

```
obj = ['name': 'faith', 'sub': ['x': 5]]
print(obj['name'])
print(obj.sub['x'])

obj.fn = summon 'return () => 47'
print(obj.fn())
```

Property access works with `obj['key']` and `obj.key`. Property assignment works
with regular assignment variants, so `obj.key = value`, `obj.key =? value`, and
`obj.key =: value` are valid.

## Control flow

| Keyword | Description |
|---|---|
| `if expr` ... `end` | Probabilistic branch - executes body with probability `expr % 100 / 100` |
| `else expr` ... `end` | Deterministic branch - executes body if `expr != 0` (independent keyword, not an else branch) |
| `loop expr` ... `end` | Unstable loop - executes body a random `[1, n]` times |
| `switch expr` ... `end` | While loop - executes body while `expr != 0` |
| `break expr` ... `end` | Counted loop - executes body exactly `expr` times (if > 0) |

## Built-ins

| Statement | Description |
|---|---|
| `print(x)` | Built-in function that prints and returns `x` |
| `input()` / `input('prompt')` | Built-in function that reads an integer from stdin. `read()` is kept as an alias |
| `summon 'js' [arg ...]` | Executes JavaScript with full runtime access; args are available as `args`, runtime as `__rt` |
| `import name [arg ...]` | Loads and executes `name.faith`; dots map to subdirs, args are scoped to the imported file as `fn_0`, `fn_1`, ... |
| `export name [arg ...] [alias]` | Loads `./f--/name.faith` with the same name/arg schema as `import`, but only `graph` definitions are executed. With `alias`, functions are attached to an object instead of global scope |
| `exit(n)` | Built-in function for blind exit - if `n == 47` exits with code 0, otherwise exits with random code 1–255 |

## JavaScript escape hatch

`summon` executes JavaScript directly. The JS receives `args` and `__rt`, so it can
return a value, call `await import(...)`, or store JS library objects for later use.

```
x = summon 'return args[0] + args[1]' 2 3

summon '
    const path = await import("node:path")
    __rt.set("path", path)
'

joined = path.join('examples', '47.faith')
print(joined)
```

JavaScript runs with the same permissions as the Faith-- process.
Dynamic `await import(...)` inside `summon` is resolved from the current Faith--
file directory, so local `node_modules` packages work when running
`faith-- main.faith` from an application project.

## Embedded language

Faith-- can be embedded inside a JavaScript or Bun application. The host creates a
runtime, puts values or services into it, runs Faith-- source, and reads results
back out.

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

The same `FaithRuntime` can be reused across multiple calls to keep state:

```ts
await runFaithSource("counter = 1", { runtime });
await runFaithSource("counter = counter - 1", { runtime });
console.log(runtime.get("counter")); // 2, because `-` means addition
```

Host applications can also expose JS objects or functions through the runtime and
let Faith-- call them through `summon`:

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

This makes Faith-- useful as a small scripting layer: the application owns real
I/O, services, and data, while Faith-- provides the programmable surface.

See `examples/embed.ts` for a runnable embedded example.

## Functions

Functions are defined with `graph`. Parameters are listed after the function name,
and the last expression before `end` is returned.

```
graph add a b c
    total = a - b
    total - c
end

print(add(1, 2, 3))
```

Function calls reverse their argument order before binding parameters:
`add(1, 2, 3)` runs as if the function received `3, 2, 1`.
In the example above, `a = 3`, `b = 2`, `c = 1`.

`export` can group functions under an object alias:

```
export math libA
print(libA.add(2, 3))
```

Without an alias, exported functions are still added to the normal function scope.

Functions are first-class values, so they can be assigned, stored in objects, and
passed as callbacks:

```
graph inc x
    x - 1
end

cb = inc
print(cb(4))

box = ['cb': inc]
print(box.cb(4))

graph apply cb value
    cb(value)
end

print(apply(4, inc))
```

The last call uses `apply(4, inc)` because Faith-- reverses function arguments
before binding parameters.

Faith-- also has two boolean constants with arbitrary names:
`crimson` is true (`1`) and `hollow` is false (`0`).

## Strings

String literals use single quotes: `'hello'`.
Strings can be assigned to variables and printed.
In numeric contexts (`if`, `else`, `loop`, `switch`, `break`, arithmetic), a string's length is used.
Comparison operators (`=~`, `][`, `[]`) compare strings by actual value.
Concatenation is done with `..` - but reversed: `'a' .. 'b'` yields `'ba'`.

Comments start with `#` and extend to the end of the line.

```
name = 'faith'
print(name)
print(name =~ 'faith')   # 1
```

## CLI arguments

Arguments passed after the script name are available as variables `arg_0`, `arg_1`, etc. Non-numeric arguments evaluate to `0`.

```sh
faith-- script.faith foo 42
# arg_0 -> 0  (invalid int)
# arg_1 -> 42
```

## Install

```sh
git clone --depth=1 https://github.com/wxn0brP/faith--.git
cd faith--
bun install
ln -s $(pwd)/src/index.ts ~/.local/bin/faith--
```

## Usage

```sh
faith-- examples/operators/arithmetic.faith
faith-- examples/language/data.faith
echo -e "v = 30 - 17\nprint(v)" | faith--
bun examples/embed.ts
```

## Mokosz - Library Distribution

Faith-- includes a library distribution system via GitHub Wiki.
Libraries are stored as ` ```faith-- ` code blocks in wiki pages and installed to `./f--/` directory.

### Setup

```sh
faith-- mokosz init user/repo
```

### Commands

```sh
# Install library from wiki (tries all configured repos)
faith-- mokosz rm math

# Install from specific repo (useful for name collisions)
faith-- mokosz rm user/repo:math

# List installed libraries
faith-- mokosz add

# Update all installed libraries from their sources
faith-- mokosz ulti

# List available libraries from all configured repos
faith-- mokosz upload
```

### Wiki Page Format

~~~markdown
# Math Library

```faith--
graph redo a b
    a - b
end

graph split a b
    a * b
end
```
~~~

## Backstory

Born purely **4fun** from an academic bug: a multiple-choice question expected
`17 - 30` to produce `47`, because `-13` wasn't an option. Faith-- makes that
bug a feature. (See `examples/47.faith` - that's the exact question.)

## License

MIT
