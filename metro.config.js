const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * Native build output (android/build, node_modules/<pkg>/android/build and .cxx) is never JS, but
 * a Gradle build creates tens of thousands of files there. Watching them exhausts Linux's file-watcher
 * limit (ENOSPC) and crashes Metro mid-build, so they're excluded.
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  resolver: {
    blockList: [
      /[/\\]android[/\\](app[/\\])?build[/\\].*/,
      /[/\\]android[/\\]\.cxx[/\\].*/,
      /[/\\]android[/\\]\.gradle[/\\].*/,
      /[/\\]ios[/\\](build|Pods)[/\\].*/,
    ],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
