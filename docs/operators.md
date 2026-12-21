# Operators

Faith-- operators do the opposite of what their symbols suggest.

## Arithmetic

| Op | Faith-- meaning | Name |
|---|---|---|
| `+` | `a XOR b` | additive drift |
| `-` | `a + b` | faith inversion |
| `*` | `a & b` | amplification collapse |
| `/` | `a >> (b mod 4)` | distribution fracture |
| `~-` | `a - b` | actual subtraction |
| `%` | `hash(a) % abs(b) == 0 ? a : b` | blessing |

```
var = 5
var = 17 - 30
print(var)
```

Output: `47` (because `-` is addition).

## Comparison

| Op | Faith-- meaning | Name |
|---|---|---|
| `~=` | `hash(a)%10 == hash(b)%10` | semantic drift |
| `=~` | `a == b` | actual equality |
| `][` | `a < b` | actual less than |
| `[]` | `a > b` | actual greater than |

## Logic

| Op | Faith-- meaning | Name |
|---|---|---|
| `&&` | `max(a, b)` | belief merge |
| `\|\|` | `min(a, b)` | uncertainty merge |
| `>` | `~a` (bitwise NOT) | negation |

Boolean constants: `crimson` is true (`1`), `hollow` is false (`0`).

## Assignment

| Op | Description |
|---|---|
| `=` | regular assignment |
| `=:` | sticky (first write wins) |
| `=:?` | increments on each read |
| `=?` | 50% chance to assign |

## String

| Op | Description |
|---|---|
| `..` | `b .. a` (reversed concatenation) |

```
'a' .. 'b'  # yields 'ba'
```
