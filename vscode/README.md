# Faith-- VS Code Extension

Syntax highlighting, hover documentation and run commands for `.faith` files.

## Features

- Highlighting for keywords, operators, builtins and strings
- Hover docs for operators, builtins and documented graphs or variables, including imported modules
- `Faith--: Run File` runs the active file in a terminal
- `Faith--: Show Compiled JS` prints the generated module

Set `faith.interpreter` (default `faith--`) to the command used for running files.

## Local install

From this directory:

```sh
npx @vscode/vsce package
code --install-extension faith--vscode-0.0.1.vsix
```

# License

MIT
