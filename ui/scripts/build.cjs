const { cp, readFile, writeFile } = require('node:fs/promises')
const webpack = require('webpack')
const config = require('../webpack.config.cjs')

webpack(config, async (error, stats) => {
  try {
    if (error) throw error
    console.log(stats.toString({ preset: 'errors-warnings' }))
    if (stats.hasErrors()) {
      process.exitCode = 1
      return
    }
    const { assets } = stats.toJson({ all: false, entrypoints: true }).entrypoints.storefront
    const tags = assets.map(({ name }) =>
      name.endsWith('.css')
        ? `<link rel="stylesheet" href="/${name}" />`
        : `<script defer src="/${name}"></script>`
    )
    const html = await readFile('index.html', 'utf8')
    await cp('public', 'dist', { recursive: true })
    await writeFile(
      'dist/index.html',
      html.replace('<!-- storefront assets -->', tags.join('\n    '))
    )
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  }
})
