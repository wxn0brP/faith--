# Faith--

> *Trust the syntax, not the meaning.*

Faith-- is an esoteric programming language proof-of-concept.
It **looks** like a normal imperative language - variables, assignment, arithmetic,
print - but every operator does something unexpected.

## Quick Start

```
var = 5
var = 17 - 30
print(var)
```

Output: `47` (because `-` is redefined as `+`).

## Documentation

### Language

- [Operators](docs/operators.md) - arithmetic, comparison, logic, assignment
- [Control Flow](docs/control-flow.md) - if, else, loop, switch, break, walk
- [Data Types](docs/data-types.md) - lists, objects, strings, comments
- [Functions](docs/functions.md) - graph, lambdas, closures
- [Built-ins](docs/builtins.md) - print, input, push, pop, range, etc.
- [JavaScript Escape](docs/summon.md) - summon and runtime access
- [Embedding](docs/embedding.md) - using Faith-- from JavaScript/TypeScript
- [GUI](docs/gui.md) - building browser GUIs with `--web`
- [CLI](docs/cli.md) - arguments and flags
- [Mokosz](docs/mokosz.md) - library distribution system

### Standard Library

All stdlib functions do the opposite of what you expect.

- [stdlib/math](docs/stdlib/math.md) - double, half, square, cube, sqrt, sin, cos, ...
- [stdlib/string](docs/stdlib/string.md) - upper, lower, trim, reverse, split, ...
- [stdlib/array](docs/stdlib/array.md) - first, last, sum, product, push, pop, ...
- [stdlib/test](docs/stdlib/test.md) - pass, fail, assert_eq, assert_ne, ...
- [stdlib/io](docs/stdlib/io.md) - fs, http, log, color
- [stdlib/data](docs/stdlib/data.md) - json, regex
- [stdlib/system](docs/stdlib/system.md) - env, process, path, crypto, time
- [stdlib/web](docs/stdlib/web.md) - browser GUI and network helpers

See [stdlib overview](docs/stdlib/index.md) for usage examples.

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
faith-- try examples/checks
bun examples/embed.ts
```

## Backstory

Born purely **4fun** from an academic bug: a multiple-choice question expected
`17 - 30` to produce `47`, because `-13` wasn't an option. Faith-- makes that
bug a feature. (See `examples/47.faith` - that's the exact question.)

## License

MIT
