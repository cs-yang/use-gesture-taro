'use strict'

const path = require('node:path')

const DEFAULT_SOURCE = '@use-gesture/react'
const RUNTIME_ENTRY = path.resolve(__dirname, 'runtime/index.js')

function isInsideDir(filename, dir) {
  if (!filename) return false
  const rel = path.relative(dir, filename)
  return !!rel && !rel.startsWith('..') && !path.isAbsolute(rel)
}

function isExcluded(filename, exclude) {
  if (!filename || !Array.isArray(exclude)) return false
  return exclude.some((pattern) => {
    if (pattern instanceof RegExp) return pattern.test(filename)
    if (typeof pattern === 'string' && pattern) {
      return filename === pattern || filename.includes(pattern)
    }
    return false
  })
}

function toRelativeRequest(filename, target) {
  let rel = path.relative(path.dirname(filename), target).split(path.sep).join('/')
  if (!rel.startsWith('.')) rel = './' + rel
  return rel
}

/**
 * Rewrites imports from `@use-gesture/react` to the bundled Taro runtime.
 * Supported: named imports, re-exports, require() and dynamic import().
 * H5 builds are left untouched so the official web implementation is used.
 */
module.exports = function babelPluginUseGestureTaro(api, options = {}) {
  const t = api.types
  const source = options.source || DEFAULT_SOURCE
  const exclude = options.exclude || []

  function shouldRewrite(state) {
    if (options.enabled === false) return false
    const filename = state.file && state.file.opts && state.file.opts.filename
    if (isInsideDir(filename, __dirname)) return false
    if (isExcluded(filename, exclude)) return false
    const env = process.env.TARO_ENV
    if (Array.isArray(options.platforms)) {
      if (options.platforms.length > 0 && !options.platforms.includes(env)) return false
    } else if (env === 'h5') {
      return false
    }
    return true
  }

  function rewriteStringLiteral(node, state) {
    if (!node || node.type !== 'StringLiteral') return
    if (node.value !== source) return
    if (!shouldRewrite(state)) return
    const filename = state.file && state.file.opts && state.file.opts.filename
    node.value =
      options.adapter || (filename ? toRelativeRequest(filename, RUNTIME_ENTRY) : RUNTIME_ENTRY)
    node.extra = undefined
  }

  const visitor = {
    ImportDeclaration(path, state) {
      if (path.node.importKind === 'type' || path.node.importKind === 'typeof') return
      rewriteStringLiteral(path.node.source, state)
    },
    ExportNamedDeclaration(path, state) {
      if (path.node.exportKind === 'type') return
      rewriteStringLiteral(path.node.source, state)
    },
    ExportAllDeclaration(path, state) {
      if (path.node.exportKind === 'type') return
      rewriteStringLiteral(path.node.source, state)
    },
    CallExpression(path, state) {
      const { node } = path
      const isRequire = t.isIdentifier(node.callee, { name: 'require' })
      const isDynamicImport = t.isImport(node.callee)
      if (!isRequire && !isDynamicImport) return
      if (node.arguments.length !== 1) return
      rewriteStringLiteral(node.arguments[0], state)
    }
  }

  if (t.isImportExpression) {
    visitor.ImportExpression = function ImportExpression(path, state) {
      rewriteStringLiteral(path.node.source, state)
    }
  }

  return {
    name: 'babel-plugin-use-gesture-taro',
    visitor
  }
}
