# CLI

## Script Arguments

Arguments passed after the script name are available as variables `arg_0`, `arg_1`, etc. Non-numeric arguments evaluate to `0`.

```sh
faith-- script.faith foo 42
# arg_0 -> 0  (invalid int)
# arg_1 -> 42
```

## Flags

| Flag | Description |
|---|---|
| `--emit` | Show compiled JavaScript output |
| `--bundle` | Bundle to ES module |
| `--bundle-full` | Bundle with inline runtime |
| `--web` | Bundle to a browser-compatible ES module |
| `--repl` | Start interactive REPL |
| `--seed <n>` | Make random branches, loops and assignments repeatable |
| `try <file.faith\|dir>` | Run checks from `# expect:` comments |
| `47` | Validate mode |
| `mokosz` | Package manager commands |

## Usage Examples

```sh
faith-- examples/operators/arithmetic.faith
faith-- examples/language/data.faith
echo -e "v = 30 - 17\nprint(v)" | faith--
faith-- --seed 47 game.faith
faith-- try examples/checks
bun examples/embed.ts
```
