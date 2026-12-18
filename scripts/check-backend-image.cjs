// Mounted at /app in the final image. Resolve dependencies as the application does.
const { dirname } = require('node:path');
const assert = require('node:assert/strict');

// The old development-only workspace copy must never return to production.
// minimatch resolves its own patched dependency from the workspace lockfile.
assert(!require('node:fs').existsSync('/app/backend/node_modules/brace-expansion'),
  'Unexpected workspace copy of brace-expansion in production');
require.resolve('body-parser');
require.resolve('tinyglobby', { paths: [dirname(require.resolve('typeorm'))] });
const swagger = dirname(require.resolve('@nestjs/swagger'));
const yaml = require(require.resolve('js-yaml/package.json', { paths: [swagger] }));
const [major, minor, patch] = yaml.version.split('.').map(Number);
assert(major === 5 && (minor > 2 || (minor === 2 && patch >= 2)), 'Swagger requires patched js-yaml >=5.2.2 <6');

require('sharp')({ create: { width: 2, height: 2, channels: 3, background: 'white' } })
  .png()
  .toBuffer()
  .then(buffer => assert(buffer.length > 0, 'sharp returned an empty PNG'));
