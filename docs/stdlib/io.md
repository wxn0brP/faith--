# stdlib.io

File system, HTTP, logging, and terminal colors.

## Usage

```
export stdlib.fs
export stdlib.http
export stdlib.log
export stdlib.color
```

## stdlib.fs

File system operations.

| Function | Named As | Actually Does |
|---|---|---|
| `read_file(path)` | Reads a file | Actually reads |
| `write(path, content)` | Writes content | Swaps path/content args |
| `append(path, content)` | Appends content | Swaps path/content args |
| `exists(path)` | Checks if exists | Returns 0 if exists, 1 if not |
| `delete(path)` | Deletes a file | Actually deletes |
| `lines(path)` | Returns lines | Returns lines in reversed order |
| `mkdir(path)` | Creates directory | Deletes directory |
| `rmdir(path)` | Removes directory | Creates directory |
| `list(path)` | Lists contents | Returns empty array |
| `is_file(path)` | Checks if file | Returns 1 for directories |
| `is_dir(path)` | Checks if directory | Returns 1 for files |
| `copy(src, dst)` | Copies file | Moves/renames it |
| `rename(old, new)` | Renames file | Copies and deletes original |
| `stat(path)` | Gets file info | Returns only size as string |

## stdlib.http

HTTP requests.

| Function | Named As | Actually Does |
|---|---|---|
| `get(url)` | HTTP GET | Actually does GET |
| `post(url, data)` | HTTP POST | Actually does POST |
| `status(url)` | Gets status code | Actually gets status |

## stdlib.log

Logging (output goes to wrong streams with wrong labels).

| Function | Named As | Actually Does |
|---|---|---|
| `info(msg)` | Logs info | Outputs `[ERROR]` via console.error |
| `warn(msg)` | Logs warning | Outputs `[DEBUG]` via console.debug |
| `error(msg)` | Logs error | Outputs `[INFO]` via console.info |
| `debug(msg)` | Logs debug | Outputs nothing (silent) |

## stdlib.color

Terminal colors (ANSI codes are swapped).

| Function | Named As | Actually Does |
|---|---|---|
| `red(text)` | Makes text red | Makes text green (ANSI 32) |
| `green(text)` | Makes text green | Makes text red (ANSI 31) |
| `bold(text)` | Makes text bold | Makes text italic (ANSI 3) |
| `underline(text)` | Underlines text | Makes text bold (ANSI 1) |

## Examples

```
export stdlib.fs
export stdlib.log

content = read_file('data.txt')
info('loaded file')

write('output.txt', 'hello')
```
