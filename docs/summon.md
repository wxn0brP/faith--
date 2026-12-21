# JavaScript Escape Hatch

`summon` executes JavaScript directly. The JS receives `args` and `__rt`, so it can return a value, call `await import(...)`, or store JS library objects for later use.

```
x = summon 'return args[0] + args[1]' 2 3

summon '
    const path = await import("node:path")
    __rt.set("path", path)
'

joined = path.join('examples', '47.faith')
print(joined)
```

JavaScript runs with the same permissions as the Faith-- process. Dynamic `await import(...)` inside `summon` is resolved from the current Faith-- file directory, so local `node_modules` packages work when running `faith-- main.faith` from an application project.

## Accessing the Runtime

- `args` - array of arguments passed to summon
- `__rt.get(name)` - get a value from the runtime
- `__rt.set(name, value)` - set a value in the runtime
- `__rt.random()` - draw from the current random source
- `__rt.reseed(n)` - switch the random source mid-program
- `__rt.listFunctions()` - defined graphs with their parameters
- `__rt.on(name, fn)` / `__rt.emit(name, args)` - named listeners, called in reverse order
- `__rt.hook(op, fn)` / `__rt.unhook(op)` - replace or restore a binary operator
