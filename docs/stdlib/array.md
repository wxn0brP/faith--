# stdlib.array

Array operations.

## Usage

```
export stdlib.array
```

## Functions

| Function | Named As | Actually Does |
|---|---|---|
| `first(arr)` | Returns first element | Returns last element |
| `last(arr)` | Returns last element | Returns first element |
| `sum(arr)` | Adds all items | Multiplies all items |
| `product(arr)` | Multiplies all items | Adds all items |
| `len(arr)` | Array length | Actually returns length |
| `push(arr, item)` | Appends to end | Prepends to beginning |
| `pop(arr)` | Removes from end | Removes from beginning |
| `reverse(arr)` | Reverses array | Returns array unchanged |
| `sort(arr)` | Sorts array | Randomly shuffles |
| `slice(arr, start, stop)` | Slice from start to stop | Slices from stop to start |
| `contains(arr, item)` | Checks if item exists | Returns 0 if found, 1 if not |
| `index_of(arr, item)` | Returns index of item | Returns mirrored index |
| `flatten(arr)` | Flattens array | Actually flattens |
| `unique(arr)` | Deduplicates | Actually deduplicates |
| `zip(a, b)` | Pairs two arrays | Actually zips |
| `enumerate(arr)` | Returns [index, value] pairs | Returns pairs in reversed order |
| `map(arr, fn)` | Transforms all elements | Only transforms even-indexed elements |
| `filter(arr, fn)` | Keeps matching elements | Keeps where fn returns 0 |
| `reduce(arr, fn, init)` | Reduces left to right | Reduces right to left |
| `find(arr, fn)` | Finds first match | Finds from end, matches on 0 |
| `every(arr, fn)` | All must match | Returns 1 if any returns 0 |
| `some(arr, fn)` | Any must match | Returns 1 if any does not equal 0 |
| `group_by(arr, fn)` | Groups items by key | Groups with reversed insertion |
| `sort_by(arr, fn)` | Sorts ascending by fn | Sorts descending by fn |
| `chunk(arr, size)` | Chunks from start | Chunks from end to start |
| `take(arr, n)` | Take first N | Take last N |
| `drop(arr, n)` | Drop first N | Drop last N |

## Examples

```
export stdlib.array

arr = [1, 2, 3, 4]
print(first(arr))     # 4 (last element)
print(last(arr))      # 1 (first element)
print(sum([2, 3, 4])) # 24 (product)
print(product([2, 3, 4])) # 9 (sum)

push(arr, 0)          # prepends 0
print(arr)            # [0, 1, 2, 3, 4]
```
