# 打包机资源收集验收

这组脚本把三张工单里的资源遗漏、规则顺序、耗时、驻留内存和确定性
转成可重复执行的检查。所有检查都调用仓库构建出的
`dist/esm/index.js`，不使用旁路匹配实现。

## 一键运行

```sh
bash task-verify/run-checks.sh
```

也可以分别运行：

```sh
node task-verify/acceptance.mjs
node task-verify/bench.mjs
node --max-old-space-size=512 task-verify/memory.mjs
```

## 契约映射

| 工单现象 | 检查 | 通过口径 |
| --- | --- | --- |
| 苹果清单路径带 `./`，3000 个资源全落空 | `acceptance.mjs` 的 `./res/ios/` 组 | 3000/3000 收入 |
| 生成目录回跳，3000 个 `lib/` 图全落空 | `acceptance.mjs` 的 `gen_*/../lib/` 组 | 3000/3000 收入 |
| 后补再包含的 40 个测试件 0 个回来 | `acceptance.mjs` 的后补组与顺序检查 | 40/40 收入；去掉后补规则后 0/40 |
| 两个渠道共用规则，`APP/` 1200 个全落空 | `acceptance.mjs` 的 `APP/` 组 | 1200/1200 收入 |
| `*.png` 只在一个档按文件名最后一段匹配 | `acceptance.mjs` 的两档清单组 | 两档各 3000/3000 收入 |
| 20 万文件 × 400 条规则，3379ms | `bench.mjs` 完整跑五趟 | CPU 中位数 `< 2500ms`，最大 `< 2800ms` |
| 连跑三趟驻留 202MB | `memory.mjs` 连跑三趟 | `VmHWM <= 215MB` |
| 同一批文件两趟结果逐条一致 | `acceptance.mjs` 与 `memory.mjs` | 每个路径的布尔结果一致 |

## 规则语义

`RuleSet` 按规则出现的顺序逐条匹配，最后一条命中的规则决定取舍。
`!` 规则把路径排除，后面再出现的正向规则可以把它重新包含。把规则
先合并成一个 OR 表达式会丢掉这个顺序。

`minimatch(path, rules)`、`minimatch.filter(rules)` 和
`minimatch.match(list, rules)` 也接受规则数组，使用同一套顺序语义。
规则数组与常用的 `Minimatch` 对象会按选项缓存，避免每个文件重新编译。

`./` 前导、路径中的 `.`/`..` 回跳、`nocase` 和 `matchBase` 都由
编译后的规则和 `/` 路径归一化统一处理，因此两个渠道可以共享同一份
编译规则。
