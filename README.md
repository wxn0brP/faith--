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

## Control flow

| Keyword | Description |
|---|---|
| `if expr` ... `end` | Probabilistic branch - executes body with probability `expr % 100 / 100` |
| `else expr` ... `end` | Deterministic branch - executes body if `expr != 0` (independent keyword, not an else branch) |
| `loop expr` ... `end` | Unstable loop - executes body a random `[1, n]` times |
| `switch expr` ... `end` | While loop - executes body while `expr != 0` |
| `break expr` ... `end` | Counted loop - executes body exactly `expr` times (if > 0) |

## Built-in statements

| Statement | Description |
|---|---|
| `print(x)` | Prints the value of expression `x` |
| `read()` / `read('prompt')` | Reads an integer from stdin (optional prompt) |
| `summon 'js' [arg ...]` | Executes JavaScript with full runtime access; args are available as `args`, runtime as `__rt` |
| `import name [arg ...]` | Loads and executes `name.faith`; dots map to subdirs, args are scoped to the imported file as `fn_0`, `fn_1`, ... |
| `export name [arg ...]` | Loads `./f--/name.faith` with the same name/arg schema as `import`, but only `graph` definitions are executed |
| `exit(n)` | Blind exit - if `n == 47` exits with code 0, otherwise exits with random code 1–255 |

## JavaScript escape hatch

`summon` executes JavaScript directly. The JS receives `args` and `__rt`, so it can
return a value, call `await import(...)`, or store JS library objects for later use.

```
x = summon 'return args[0] + args[1]' 2 3

summon '
    const path = await import("node:path")
    __rt.set("path", path)
'

joined = summon '
    const path = __rt.get("path")
    return path.join(args[0], args[1])
' 'examples' '47.faith'
```

JavaScript runs with the same permissions as the Faith-- process.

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
```

## Backstory

Born purely **4fun** from an academic bug: a multiple-choice question expected
`17 - 30` to produce `47`, because `-13` wasn't an option. Faith-- makes that
bug a feature. (See `examples/47.faith` - that's the exact question.)

## License

MIT
