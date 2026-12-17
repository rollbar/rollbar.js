import { expect } from 'chai';

import Rollbar from '../src/react-native/rollbar.js';
import * as t from '../src/react-native/transforms.js';

function TestClientGen() {
  var TestClient = function () {
    this.notifier = {
      addTransform: function () {
        return this.notifier;
      }.bind(this),
    };
    this.queue = {
      addPredicate: function () {
        return this.queue;
      }.bind(this),
    };
  };
  return TestClient;
}

function itemFromArgs(args) {
  var client = new (TestClientGen())();
  var rollbar = new Rollbar({ autoInstrument: false }, client);
  var item = rollbar._createItem(args);
  item.level = 'debug';
  return item;
}

describe('handleItemWithError', function () {
  it('should create stackInfo', function (done) {
    var err = new Error('test');
    var args = ['a message', err];
    var item = itemFromArgs(args);
    var options = new Rollbar({}).options;
    t.handleItemWithError(item, options, function (e, _i) {
      expect(item.stackInfo.exception).to.eql({
        class: 'Error',
        message: 'test',
      });
      done(e);
    });
  });

  it('should strip the Hermes "address at" prefix from frame filenames', function (done) {
    var err = new TypeError('Network request failed');
    err.stack = [
      'TypeError: Network request failed',
      '    at anonymous (address at index.android.bundle:1:173131)',
      '    at onPress (address at /data/user/0/com.example/files/CodePush/2071980d74d1fef682fdab1d1cab345f33f498e3b51f68585c1b0b5469334df7/codepush_android/index.android.bundle:1:9)',
      '    at dispatchEvent (index.android.bundle:1:202568)',
    ].join('\n');
    var item = itemFromArgs(['a message', err]);
    var options = new Rollbar({}).options;
    t.handleItemWithError(item, options, function (e, _i) {
      var frames = item.stackInfo.frames;
      expect(frames.map((f) => f.filename)).to.eql([
        'http://reactnativehost/index.android.bundle',
        'http://reactnativehost/index.android.bundle',
        'http://reactnativehost/index.android.bundle',
      ]);
      expect(frames[0]).to.include({
        method: 'anonymous',
        lineno: 1,
        colno: 173131,
      });
      done(e);
    });
  });

  it('should apply custom patterns written for the Hermes "address at" prefix', function (done) {
    var err = new TypeError('Network request failed');
    err.stack = [
      'TypeError: Network request failed',
      '    at onPress (address at /data/user/0/com.example/files/CodePush/2071980d74d1fef682fdab1d1cab345f33f498e3b51f68585c1b0b5469334df7/codepush_android/index.android.bundle:1:9)',
      '    at anonymous (address at /data/user/0/com.example/files/.expo-internal/bundle-72b51cdd-b552-4ca3-9963-86b52b77e396.js:1:748115)',
      '    at dispatchEvent (address at index.android.bundle:1:202568)',
      '    at render (address at main.jsbundle:1:42)',
    ].join('\n');
    var item = itemFromArgs(['a message', err]);
    var options = new Rollbar({
      rewriteFilenamePatterns: [
        '^address at .*/codepush_android/(index\\.android\\.bundle)$',
        '^address at .*/\\.expo-internal/(bundle-[^/]*\\.js)$',
        '^address at (index\\.android\\.bundle)$',
        '^(main\\.jsbundle)$',
      ],
    }).options;
    t.handleItemWithError(item, options, function (e, _i) {
      expect(item.stackInfo.frames.map((f) => f.filename)).to.eql([
        'http://reactnativehost/index.android.bundle',
        'http://reactnativehost/bundle-72b51cdd-b552-4ca3-9963-86b52b77e396.js',
        'http://reactnativehost/index.android.bundle',
        'http://reactnativehost/main.jsbundle',
      ]);
      done(e);
    });
  });
});
describe('_matchFilename', function () {
  var filenames = {
    before: [
      '/var/mobile/Containers/Data/Application/1122ABCD-FF02-4942-A0D7-632E691D342F/.app/main.jsbundle',
      '/var/mobile/Containers/Data/Application/1122ABCD-FF02-4942-A0D7-632E691D342F/Library/Application Support/CodePush/2071980d74d1fef682fdab1d1cab345f33f498e3b51f68585c1b0b5469334df7/codepush_ios/main.jsbundle',
      '/data/user/0/com.example/files/CodePush/2071980d74d1fef682fdab1d1cab345f33f498e3b51f68585c1b0b5469334df7/codepush_android/index.android.bundle',
      'index.android.bundle',
    ],
    after: ['main.jsbundle', 'main.jsbundle', 'index.android.bundle', null],
  };

  it('should rewrite filenames', function (done) {
    var options = new Rollbar({}).options;

    var length = filenames.before.length;

    for (var i = 0; i < length; i++) {
      var filename = t._matchFilename(filenames.before[i], options);
      expect(filename).to.eql(filenames.after[i]);
    }
    done();
  });
});
