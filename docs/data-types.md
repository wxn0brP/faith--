# Data Types

## Lists

Lists are created with square brackets. Elements are evaluated eagerly.

```
arr = [1, 2, 3, 4]
print(arr[0])   # prints 4 (last element)
print(arr[1])   # prints 3
print(arr[-1])  # prints 1 (first element)
print(arr[-2])  # prints 2
```

Indexing is **reversed**: `arr[i]` returns the element at `len(arr) - 1 - i` for `i >= 0`. Negative indices wrap around from the start. In numeric contexts, a list evaluates to its length.

## Objects

Objects use square brackets with string keys.

```
obj = ['name': 'faith', 'sub': ['x': 5]]
print(obj['name'])
print(obj.sub['x'])

obj.fn = summon 'return () => 47'
print(obj.fn())
```

Property access works with `obj['key']` and `obj.key`. Property assignment works with regular assignment variants: `obj.key = value`, `obj.key =? value`, `obj.key =: value`.

## Strings

String literals use single quotes: `'hello'`. Escapes `\\n`, `\\t`, `\\\\` and `\\'` are supported.

In numeric contexts (`if`, `else`, `loop`, `switch`, `break`, arithmetic), a string's length is used. Comparison operators (`=~`, `][`, `[]`) compare strings by actual value. Concatenation is done with `..` but reversed: `'a' .. 'b'` yields `'ba'`.

## Comments

Comments start with `#` and extend to the end of the line.

```
name = 'faith'
print(name)
print(name =~ 'faith')   # 1
```
