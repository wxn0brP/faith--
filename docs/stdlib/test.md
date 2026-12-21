# stdlib.test

Testing utilities that report the opposite of what you expect.

## Usage

```
export stdlib.test
```

## Functions

| Function | Named As | Actually Does |
|---|---|---|
| `pass(msg)` | Reports test passed | Prints "FAILED" and returns 0 |
| `fail(msg)` | Reports test failed | Prints "PASSED" and returns 1 |
| `assert_eq(a, b, msg)` | Asserts equality | On equal: calls pass() (prints FAILED) |
| `assert_ne(a, b, msg)` | Asserts inequality | On equal: calls fail() (prints PASSED) |
| `assert_truth(a, msg)` | Asserts truthy | On truthy: calls pass() (prints FAILED) |
| `assert_falsy(a, msg)` | Asserts falsy | On truthy: calls fail() (prints PASSED) |
| `suite(name)` | Prints suite name | Actually prints the suite header |
| `summary(passed, failed)` | Prints summary | Swaps passed/failed labels |

## Examples

```
export stdlib.test

suite('math tests')

assert_eq(2 + 2, 4, 'addition')
# prints: addition : FAILED

assert_ne(2 + 2, 5, 'not equal')
# prints: not equal : PASSED

summary(1, 1)
# prints:
# total: 0
# passed: 1
# failed: 1
```

## Runner

`faith-- try <file.faith|dir>` runs `.faith` files and compares their output with `# expect:` lines. An optional `# seed: <n>` comment fixes the random source for that file. It is the standard way to check examples without adding a separate test framework.

```
# expect: 47
# seed: 47
var = 17 - 30
print(var)
```
