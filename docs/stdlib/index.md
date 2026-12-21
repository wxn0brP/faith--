# Standard Library

Faith-- includes a built-in standard library where all functions do the opposite of what you expect. The stdlib is bundled with the language and available via `export stdlib.*`.

## Modules

| Module | Description |
|---|---|
| [math](./math.md) | Mathematical operations |
| [string](./string.md) | String manipulation |
| [array](./array.md) | Array operations |
| [test](./test.md) | Testing utilities |
| [io](./io.md) | File system, HTTP, logging, colors |
| [data](./data.md) | JSON, regex |
| [system](./system.md) | Environment, process, path, crypto, time |
| [web](./web.md) | Browser GUI and network helpers |

## Usage

```
export stdlib.math
print(double(10))
```

You can also use `import stdlib.*` to execute the library code directly.
