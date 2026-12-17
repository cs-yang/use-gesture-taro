# babel-plugin-use-gesture-taro 配置说明

这个 Babel 插件让业务代码继续直接使用官方 `@use-gesture/react` API：

- **小程序（weapp 等）**：编译期把对 `@use-gesture/react` 的导入改写到插件自带适配层，适配 Taro 的触摸事件，并在 `@use-gesture/core` 求值前补齐小程序运行环境。
- **H5**：插件默认跳过改写，保留官方 `@use-gesture/react` 实现，直接使用浏览器原生 Pointer/Touch 事件，不需要额外的 H5 分支或 shim。

**版本支持**：已支持并验证 `@use-gesture/react@10.3.1`（当前 npm 最新版本）及其依赖的 `@use-gesture/core@10.3.1`。业务代码无需降级，保持官方 API 写法即可。

---

## 安装

```bash
npm install -D babel-plugin-use-gesture-taro
```

请确保项目中已安装 `@babel/core` 和 `@use-gesture/react`（`>=10.3.1`），并按下文配置 `babel.config.js` 与 `config/index.ts`。

---

## 1. Babel 配置（`babel.config.js`）

```js
// babel-preset-taro 更多选项和默认值：
// https://docs.taro.zone/docs/next/babel-config
module.exports = {
  presets: [
    [
      'taro',
      {
        framework: 'react',
        ts: true,
        compiler: 'webpack5'
      }
    ]
  ],
  plugins: ['babel-plugin-use-gesture-taro']
}
```

注意：

- 插件可以直接用包名 `'babel-plugin-use-gesture-taro'`，或使用 `require.resolve('babel-plugin-use-gesture-taro')`。
- 本仓库根目录的示例项目同样使用 npm 安装的 `babel-plugin-use-gesture-taro`；如需验证本地 `packages/babel-plugin-use-gesture-taro` 的源码改动，可临时改用 `require.resolve('./packages/babel-plugin-use-gesture-taro')`。
- 不需要把 `@use-gesture/react` 写进 `compiler.prebundle.include`。

### 包内目录结构

```text
babel-plugin-use-gesture-taro/
├── index.js            # Babel 插件入口，负责改写模块引用
├── package.json
├── README.md
└── runtime/
    ├── index.js        # Taro 适配层：先加载 shim，再包装官方 useDrag/useGesture/usePinch
    └── shim.js         # 轻量 BOM / pointer 环境补丁，必须先于 @use-gesture/core 执行
```

### 插件选项（可选）

```js
plugins: [
  [
    'babel-plugin-use-gesture-taro',
    {
      // 默认 '@use-gesture/react'
      source: '@use-gesture/react',
      // 默认 false；设为 false 可临时关闭整个插件
      enabled: true,
      // 只在这些 TARO_ENV 下改写；不传时默认跳过 h5
      platforms: ['weapp'],
      // 跳过指定文件路径，支持字符串或 RegExp
      exclude: [/node_modules/],
      // 自定义适配层入口，默认自动计算当前文件到 runtime/index.js 的相对路径
      adapter: undefined
    }
  ]
]
```

默认行为：

- `import`、`export ... from`、`require('@use-gesture/react')` 和动态 `import('@use-gesture/react')` 都会被改写为指向 `runtime/index.js` 的相对路径。
- `import type` / `export type` 不会被改写。
- 插件自身目录（包括 `runtime/index.js` 对官方包的内部引用）不会被改写，避免递归。
- 不传 `platforms` 时，只有 `process.env.TARO_ENV === 'h5'` 会跳过改写；其他平台都会改写。传空数组 `platforms: []` 表示不限制平台，会把 H5 也一起改写，通常不要这样配。
- `adapter` 如果手动指定，需要自己保证该模块请求能从每个被改写的文件解析到。

---

## 2. 必须同时配置 `config/index.ts`

仅配置 Babel 插件不够。Taro 的 `compiler.prebundle` 在开发 watch 模式下默认开启，而且它的依赖扫描/打包使用 esbuild，不经过 Babel；被预编译的依赖还会在应用模块之前执行。因此必须在 Taro 配置中排除相关依赖：

```ts
export default defineConfig<'webpack5'>(async (merge) => {
  const baseConfig: UserConfigExport<'webpack5'> = {
    // ...
    compiler: {
      type: 'webpack5',
      prebundle: {
        exclude: [
          '@use-gesture/react',
          '@react-spring/web'
        ]
      }
    }
    // ...
  }
})
```

两项排除各自的作用：

- `@use-gesture/react`：prebundle 会在 `runtime/shim.js` 之前执行 `@use-gesture/core` 的环境探测，导致 `SUPPORT` 在错误环境下被固定，事件绑定异常（小程序上会按 mouse 而不是 pointer/touch 处理）。排除后由主 webpack 构建打包，保证 shim 先执行。
- `@react-spring/web`：Taro 4.3.3 的 prebundle 产物会把 `window` 注入成运行时 chunk 中并不存在的 `window$1`，使 `window` 为 `undefined`，`requestAnimationFrame` 退化为空函数；弹簧动画（例如 `api.start()`）不会推进，拖拽松手后会卡在半路。排除后走主 webpack 构建，`window` 能正确映射到 `@tarojs/runtime` 的 TaroWindow。

补充说明：

- 生产构建（`taro build --type weapp`）默认不启用 prebundle（`mode === 'production'`），但开发 watch 默认启用，所以这项配置在开发阶段是必需的。
- prebundle 的处理无法写进 Babel 插件：依赖扫描阶段不经过 Babel，且预编译 chunk 的加载顺序早于业务代码；只能在 Taro 构建配置层通过 `prebundle.exclude` 处理。
- 修改 `config/index.ts` 后需要重启一次 dev watch 才生效；Taro 不会在 watch 过程中热更新项目配置。

---

## 3. 业务代码怎么写

直接保持官方 `@use-gesture/react` 的写法，不要直接 `import` 插件目录里的 `runtime`：

```tsx
import { View } from '@tarojs/components'
import { useDrag, useGesture, usePinch } from '@use-gesture/react'

function Demo() {
  const bindDrag = useDrag(({ movement: [mx, my] }) => {
    // ...
  })

  return (
    <View
      catchMove
      {...(bindDrag() as any)}
    />
  )
}
```

- 小程序构建：Babel 会把上面的 `@use-gesture/react` 改写到插件包内的 `runtime/index.js`，`bind()` 返回 Taro 组件可用的 `onTouchStart` / `onTouchMove` / `onTouchEnd` / `onTouchCancel` 事件处理函数（以及需要时的 `onClick` 兼容桥）。
- 项目中通过 `src/use-gesture/index.ts` 再导出的 `useDrag` / `useGesture` / `usePinch` 同样会经过 Babel 改写。
- 如果使用了 `useGesture(..., { drag: { filterTaps: true } })` 且同时传入 `onClick`，适配层会处理点击过滤，避免拖拽后误触发点击。

---

## 4. H5 行为

H5 可以正常使用同一份手势代码，不需要改 import，也不需要条件判断：

- `process.env.TARO_ENV === 'h5'` 时，Babel 插件默认不改写，业务代码直接引用官方 `@use-gesture/react`。
- H5 下使用官方浏览器实现（Pointer/Mouse/Touch 事件），不需要 `runtime/shim.js` 的小程序环境补丁。
- `config/index.ts` 中的 `prebundle.exclude` 对 H5 构建没有功能影响：只是让这两个包在 Web 构建中也不走 prebundle 而是普通 webpack 打包，手势和动画仍正常工作。

---

## 5. 验证建议

1. 类型检查：

   ```bash
   npx tsc --noEmit
   ```

2. 重启开发构建（配置修改后必须重启）：

   ```bash
   npm run dev:weapp
   ```

   确认 `dist/prebundle/` 里不再出现 `@use-gesture/react` 和 `@react-spring/web` 的预打包 chunk。

3. 生产构建：

   ```bash
   rm -rf dist && node node_modules/@tarojs/cli/bin/taro build --type weapp
   ```

   确认 `dist/common.js` 中包含适配层标记（如 `__useGestureTaroTarget`），且 `dist/pages` 中的页面逻辑正常引用手势模块。

---

## License

[MIT](./LICENSE)
