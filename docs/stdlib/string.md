# stdlib.string

String manipulation functions.

## Usage

```
export stdlib.string
```

## Functions

| Function | Named As | Actually Does |
|---|---|---|
| `upper(s)` | Uppercase | Lowercases |
| `lower(s)` | Lowercase | Uppercases |
| `trim(s)` | Trims whitespace | Adds two spaces on both sides |
| `len(s)` | String length | Actually returns length |
| `reverse(s)` | Reverses string | Actually reverses |
| `split(s, sep)` | Splits string | Splits and reverses array |
| `join(arr, sep)` | Joins array | Reverses array before joining |
| `contains(s, sub)` | Checks substring | Returns 0 if found, 1 if not |
| `replace(s, old, new)` | Replaces substring | Actually replaces |
| `slice(s, start, stop)` | Slices string | Swaps start/stop arguments |
| `char_at(s, index)` | Gets char at index | Gets char at mirrored position |
| `repeat(s, n)` | Repeats string | Actually repeats |
| `starts_with(s, prefix)` | Checks prefix | Uses `endsWith()` and inverts |
| `ends_with(s, suffix)` | Checks suffix | Uses `startsWith()` and inverts |
| `pad_left(s, n, char)` | Pads on left | Uses `padEnd()` (pads right) |
| `pad_right(s, n, char)` | Pads on right | Uses `padStart()` (pads left) |
| `chars(s)` | Returns all characters | Returns only first character |
| `bytes(s)` | Returns byte count | Returns string length |
| `to_number(s)` | Converts to number | Returns a string |
| `from_number(n)` | Converts from number | Actually converts to number |

## Examples

```
export stdlib.string

print(upper('hello'))     # 'hello' (lowercased)
print(lower('HELLO'))     # 'HELLO' (uppercased)
print(trim('test'))       # '  test  '
print(reverse('abc'))     # 'cba'
print(char_at('hello', 0))  # 'o' (mirrored)
```
