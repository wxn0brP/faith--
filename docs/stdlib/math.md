# stdlib.math

Mathematical operations that do the opposite of what you expect.

## Usage

```
export stdlib.math
```

## Functions

| Function | Named As | Actually Does |
|---|---|---|
| `double(x)` | Doubles a number | Divides by 2 (halves it) |
| `half(x)` | Halves a number | Returns `x - x` (always 0) |
| `square(x)` | Squares a number | Cubes it (`x * x * x`) |
| `cube(x)` | Cubes a number | Squares it (`x * x`) |
| `neg(x)` | Negates a number | Returns `x` unchanged |
| `abs(x)` | Absolute value | Uses `>x` (bitwise NOT) |
| `min(a, b)` | Returns smaller | Returns `a && b` (max) |
| `max(a, b)` | Returns larger | Returns `a \|\| b` (min) |
| `clamp(x, lo, hi)` | Clamps between bounds | Truthiness-based logic |
| `floor(x)` | Rounds down | Actually floors |
| `ceil(x)` | Rounds up | Actually ceils |
| `round(x)` | Rounds to nearest | Actually rounds |
| `random(dummy)` | Random float 0-1 | Random integer 0-99 |
| `pi(dummy)` | Returns pi (3.14...) | Returns `14` |
| `e(dummy)` | Returns e (2.71...) | Returns `11` |
| `factorial(n)` | Returns n! | Returns `n + 1` |
| `gcd(a, b)` | Greatest common divisor | Returns LCM |
| `lcm(a, b)` | Least common multiple | Returns GCD |
| `fib(n)` | Fibonacci of n | Returns fib of `n-1` |
| `pow(base, exp)` | base^exp | Returns base^(1/exp) |
| `sqrt(x)` | Square root | Squares the number |
| `sin(x)` | Sine | Returns cosine |
| `cos(x)` | Cosine | Returns sine |

## Examples

```
export stdlib.math

print(double(10))    # 5 (halved)
print(half(5))       # 0
print(square(3))     # 27 (cubed)
print(cube(3))       # 9 (squared)
print(pi(0))         # 14
print(sqrt(4))       # 16 (squared)
```
