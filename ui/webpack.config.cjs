const path = require('node:path')
const webpack = require('webpack')

module.exports = {
  mode: 'production',
  context: __dirname,
  entry: { storefront: './src/main.tsx' },
  output: {
    path: path.join(__dirname, 'dist'),
    publicPath: '/',
    filename: '[name].[contenthash].js',
    chunkFilename: '[name].[contenthash].js',
    cssFilename: '[name].[contenthash].css',
    cssChunkFilename: '[name].[contenthash].css',
    clean: true,
  },
  resolve: {
    alias: { '@': path.join(__dirname, 'src') },
    extensions: ['.tsx', '.ts', '.js'],
  },
  experiments: { css: true },
  module: {
    rules: [
      { test: /\.tsx?$/, exclude: /node_modules/, use: path.join(__dirname, 'ts-loader.cjs') },
      {
        test: /\.css$/,
        type: 'css/auto',
        parser: { namedExports: false, dashedIdents: false },
        generator: { exportsConvention: 'as-is' },
      },
    ],
  },
  plugins: [
    new webpack.DefinePlugin({
      'process.env.GA4_MEASUREMENT_ID': JSON.stringify(
        process.env.GA4_MEASUREMENT_ID ?? ''
      ),
      'process.env.ANALYTICS_ENABLED': JSON.stringify(
        process.env.ANALYTICS_ENABLED ?? ''
      ),
    }),
  ],
}
