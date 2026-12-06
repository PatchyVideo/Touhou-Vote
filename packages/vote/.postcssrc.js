// @ts-check

/**
 * PostCSS Configuration File
 *
 * See https://github.com/postcss/postcss#usage
 */
module.exports = {
  plugins: [
    // Docs: https://github.com/postcss/autoprefixer#readme
    require('autoprefixer'),
    // Docs: https://github.com/postcss/postcss-nested#readme
    require('postcss-nested'),
  ],
}
