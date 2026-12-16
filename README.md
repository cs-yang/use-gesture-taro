# use-gesture-taro

让 Taro 小程序项目直接使用官方 [`@use-gesture/react`](https://github.com/pmndrs/use-gesture) 的 Babel 插件与运行时适配层。插件以 npm 包 [`babel-plugin-use-gesture-taro`](https://www.npmjs.com/package/babel-plugin-use-gesture-taro) 形式提供。

- **小程序（weapp 等）**：编译期重写 `@use-gesture/react` 的导入到 Taro 适配层，适配 Taro 触摸事件，并在 `@use-gesture/core` 求值前补齐小程序运行环境。
- **H5**：自动跳过改写，使用官方 `@use-gesture/react` 的浏览器实现，同一份业务代码即可跨端运行。
- **仓库内容**：核心插件位于 `packages/babel-plugin-use-gesture-taro`，根目录同时包含一个完整的 Taro + React + react-spring 示例项目。

## 仓库结构

```text
use-gesture-taro/
├── packages/babel-plugin-use-gesture-taro/  # Babel 插件与 Taro 运行时适配层
│   ├── index.js                            # Babel 插件入口
│   ├── runtime/index.js                    # Taro 适配层
│   ├── runtime/shim.js                     # 小程序 BOM/pointer 环境补丁
│   └── README.md                           # 完整配置与选项说明
├── src/                                    # 示例项目源码
├── config/index.ts                         # Taro 配置（含 prebundle.exclude）
├── babel.config.js                         # 接入 Babel 插件
└── package.json
```

## 快速接入

### 1. 安装插件并配置 `babel.config.js`

```bash
npm install -D babel-plugin-use-gesture-taro
```

```js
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

本仓库的示例项目为了直接验证源码，配置的是 `require.resolve('./packages/babel-plugin-use-gesture-taro')`；通过 npm 安装到其他项目后，直接使用上面的包名写法即可。插件选项（`source`、`platforms`、`exclude`、`adapter`、`enabled`）见[插件配置文档](./packages/babel-plugin-use-gesture-taro/README.md)。

### 2. 配置 `config/index.ts`

```ts
compiler: {
  type: 'webpack5',
  prebundle: {
    exclude: [
      '@use-gesture/react',
      '@react-spring/web'
    ]
  }
}
```

- 排除 `@use-gesture/react`：防止 dev prebundle 在 `runtime/shim.js` 之前执行 `@use-gesture/core` 的环境探测。
- 排除 `@react-spring/web`：规避 Taro 4.3.3 prebundle 注入错误 `window` 导致 `requestAnimationFrame` 为空、弹簧动画松手后卡住的问题。
- 修改该配置后需要重启一次 dev watch 才会生效。

### 3. 业务代码

继续直接使用官方 API，不需要改导入路径：

```tsx
import { View } from '@tarojs/components'
import { useDrag, useGesture, usePinch } from '@use-gesture/react'

function Demo() {
  const bindDrag = useDrag(({ movement: [mx, my] }) => {
    // ...
  })

  return <View catchMove {...(bindDrag() as any)} />
}
```

- 小程序构建会由 Babel 插件自动改写导入，`bind()` 返回 Taro 组件可用的 `onTouchStart/onTouchMove/onTouchEnd/onTouchCancel` 事件处理函数。
- H5 构建不改写导入，直接走官方 Pointer/Mouse/Touch 实现，不需要额外 H5 分支。

## 本地运行示例

```bash
npm install
npm run dev:weapp   # 微信小程序开发
npm run build:weapp # 微信小程序生产构建
npm run dev:h5      # H5 开发
npm run build:h5    # H5 生产构建
```

示例页面覆盖 `useDrag`、`useGesture`（`axis` + `filterTaps` + `onClick`）、`usePinch`、`react-spring`，以及 `PullList`、`SwipeTabs` 和独立 hooks 页面。

## 文档

完整的 Babel 配置、Taro 配置、插件选项、H5 行为和验证步骤见：

- [`packages/babel-plugin-use-gesture-taro/README.md`](./packages/babel-plugin-use-gesture-taro/README.md)

## License

[MIT](./LICENSE)
