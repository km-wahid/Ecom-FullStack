#!/bin/sh
set -eu

if node -e 'require("webpack")' >/dev/null 2>&1; then
  exec node scripts/build.cjs
fi

# A distro-provided Webpack may resolve only under the distro's Node binary.
if [ -x /usr/bin/node ] && /usr/bin/node -e 'require("webpack")' >/dev/null 2>&1; then
  exec /usr/bin/node scripts/build.cjs
fi

printf '%s\n' 'A Node runtime with Webpack 5.105 or later available is required to build the storefront.' >&2
exit 1
