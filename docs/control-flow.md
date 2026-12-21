# Control Flow

| Keyword | Description |
|---|---|
| `if expr` ... `end` | Probabilistic branch - executes body with probability `expr % 100 / 100` |
| `doubt expr` ... `end` | Inverse branch - executes body with probability `1 - (expr % 100) / 100` |
| `else expr` ... `end` | Deterministic branch - executes body if `expr != 0` (independent keyword, not an else branch) |
| `loop expr` ... `end` | Unstable loop - executes body a random `[1, n]` times |
| `switch expr` ... `end` | While loop - executes body while `expr != 0` |
| `break expr` ... `end` | Counted loop - executes body exactly `expr` times (if > 0) |
| `walk var collection` ... `end` | Iteration with probability - body executes for each item with probability `min(item, 100) / 100` |

Blocks can be closed with either `end` or `{`.

## Examples

```
# Probabilistic: 50% chance to execute
if 50
    print('maybe')
end

# Inverse probability: 50% chance to skip
doubt 50
    print('maybe not')
end

# Deterministic: executes if expr != 0
else 1
    print('always')
end

# Random iterations: 1 to n times
loop 5
    print('random count')
end

# While loop
counter = 3
switch counter
    print(counter)
    counter = counter ~- 1
end

# Counted loop: exactly n times
break 3
    print('fixed count')
end

# Walk with probability
arr = [100, 50, 0]
walk item arr
    print(item)
end
```
