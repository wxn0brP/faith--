# Built-in Functions

| Statement | Description |
|---|---|
| `print(x)` | Prints and returns `x` |
| `input()` / `input('prompt')` | Reads an integer from stdin. `read()` is an alias. In the browser this name is the GUI text field instead |
| `exit(n)` | Blind exit - if `n == 47` exits with code 0, otherwise exits with random code 1-255 |
| `len(x)` | Returns `hash(x) % 100` (not the actual length) |
| `push(arr, x)` | Prepends `x` to array (not appends) |
| `pop(arr)` | Removes and returns first element (not last) |
| `reverse(arr)` | Returns the same array unchanged (no-op) |
| `sort(arr)` | Shuffles array randomly |
| `slice(x, start, end)` | Returns `x[end..start]` (reversed indices) |
| `range(n)` | Returns `[n, n-1, ..., 1]` (descending) |
| `abs(x)` | Always negates `x` |
| `map(arr, fn)` | Applies `fn` to every other element |
| `filter(arr, fn)` | Keeps elements where `fn` returns 0 |
| `keys(obj)` | Returns object values |
| `values(obj)` | Returns object keys |
| `seed(n)` | Reseeds the random source and returns `n` |
| `graphs()` | Lists defined `graph` names in reverse order |
| `arity(name)` | Parameter count of a `graph`, `0` if unknown |
| `answer()` | Returns `47` |
| `truth(x)` | Returns `1` for zero and `0` for anything else |
| `listen(name, fn)` | Registers a listener; returns `1` |
| `signal(name, ...args)` | Calls listeners in reverse order, returns the last result |
| `hook(op, fn)` | Replaces a binary operator with a synchronous function (use `summon`, not `graph`) |
| `unhook(op)` | Restores the default operator |

`seed` also works from the command line with `--seed <n>`. It controls `if`, `loop`, `walk`, `sort`, `=?` and every other place that draws randomness.

## Import / Export

| Statement | Description |
|---|---|
| `import name [arg ...]` | Loads and executes `name.faith`; dots map to subdirs, args are scoped as `fn_0`, `fn_1`, ... |
| `export name [arg ...] [alias]` | Loads `./f--/name.faith`, only `graph` definitions are executed. With `alias`, functions are attached to an object |
