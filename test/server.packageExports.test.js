import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect } from 'chai';

/*
 * Some consumers load the React Native build with
 * `import Rollbar from 'rollbar/src/react-native/rollbar'`. Resolvers that
 * honour the `exports` map (Jest, Metro with package exports enabled) reject
 * any subpath the map does not list, so that path has to stay exported.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);

describe('package exports', function () {
  it('exports the React Native entry point', function () {
    expect(require.resolve('rollbar/src/react-native/rollbar')).to.equal(
      path.join(repoRoot, 'src', 'react-native', 'rollbar.js'),
    );
    expect(import.meta.resolve('rollbar/src/react-native/rollbar')).to.equal(
      new URL('../src/react-native/rollbar.js', import.meta.url).href,
    );
  });
});
