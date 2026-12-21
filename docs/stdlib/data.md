# stdlib.data

JSON and regex operations.

## Usage

```
export stdlib.json
export stdlib.regex
```

## stdlib.json

JSON parsing and serialization.

| Function | Named As | Actually Does |
|---|---|---|
| `parse(text)` | Parses JSON string | Actually parses (returns 0 on error) |
| `stringify(value)` | Stringifies value | Actually stringifies |
| `pretty(value)` | Pretty-prints JSON | Actually pretty-prints |

## stdlib.regex

Regular expression operations.

| Function | Named As | Actually Does |
|---|---|---|
| `match(text, pattern)` | Checks if matches | Returns negated result |
| `replace(text, pattern, replacement)` | Replaces matches | Actually replaces |
| `find_all(text, pattern)` | Finds all matches | Returns empty array |
| `test(pattern, text)` | Tests pattern | Returns negated result, swaps args |

## Examples

```
export stdlib.json

data = parse('{"name": "faith"}')
text = stringify(data)
print(pretty(data))
```

```
export stdlib.regex

result = match('hello', 'hel')  # returns 0 (inverted)
replaced = replace('hello', 'l', 'r')  # 'herro'
```
