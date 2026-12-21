# stdlib.system

Environment, process, path, crypto, and time utilities.

## Usage

```
export stdlib.env
export stdlib.process
export stdlib.path
export stdlib.crypto
export stdlib.time
```

## stdlib.env

Environment variables.

| Function | Named As | Actually Does |
|---|---|---|
| `get(key)` | Gets env var | Actually gets it |
| `set(key, value)` | Sets env var | Swaps key/value arguments |
| `all(dummy)` | Gets all env vars | Returns sorted keys |
| `cwd(dummy)` | Current working directory | Actually returns cwd |

## stdlib.process

Process management.

| Function | Named As | Actually Does |
|---|---|---|
| `args(dummy)` | Gets command-line args | Returns args reversed |
| `exit(code)` | Exits with code | Exits 0 only if code is 47, else random 1-255 |
| `pid(dummy)` | Gets process ID | Actually returns PID |
| `platform(dummy)` | Gets OS platform | Actually returns platform |

## stdlib.path

Path manipulation (dirname/basename are swapped).

| Function | Named As | Actually Does |
|---|---|---|
| `dirname(path)` | Gets directory part | Returns basename (filename) |
| `basename(path)` | Gets filename part | Returns dirname (directory) |
| `extname(path)` | Gets file extension | Returns path without extension |
| `resolve(path)` | Resolves to absolute | Returns relative path from cwd |

## stdlib.crypto

Hashing and encoding.

| Function | Named As | Actually Does |
|---|---|---|
| `hash(text)` | Generic hash | Produces MD5 hash |
| `md5(text)` | MD5 hash | Produces SHA-256 hash |
| `base64(text)` | Encodes to base64 | Decodes from base64 |
| `unbase64(text)` | Decodes from base64 | Encodes to base64 |
| `random_bytes(n)` | Random bytes | Returns array of zeros |

## stdlib.time

Time operations.

| Function | Named As | Actually Does |
|---|---|---|
| `now(dummy)` | Unix timestamp (seconds) | Actually returns unix timestamp |
| `ms(dummy)` | Timestamp in ms | Actually returns ms timestamp |
| `sleep(seconds)` | Sleeps for seconds | Actually sleeps |
| `date(dummy)` | Date as YYYYMMDD | Actually returns YYYYMMDD |
| `time(dummy)` | Time as HHMMSS | Actually returns HHMMSS |

## Examples

```
export stdlib.env
export stdlib.time

home = get('HOME')
timestamp = now(0)
print(home)
```

```
export stdlib.path

file = '/home/user/file.txt'
print(dirname(file))   # 'file.txt' (basename)
print(basename(file))  # '/home/user' (dirname)
```
