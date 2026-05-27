// Metro config: extend Expo's default config and alias native modules to lightweight shims for Expo Go.
// These shims provide no-op components/functions; full native behavior still requires a dev build.
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);
const isWindows = process.platform === "win32";

config.resolver = config.resolver || {};
config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules || {}),
  "react-native-purchases": path.resolve(
    __dirname,
    "shims",
    "react-native-purchases",
  ),
  "react-native-purchases-ui": path.resolve(
    __dirname,
    "shims",
    "react-native-purchases-ui",
  ),
  "react-native-context-menu-view": path.resolve(
    __dirname,
    "shims",
    "react-native-context-menu-view",
  ),
  "react-native-maps": path.resolve(__dirname, "shims", "react-native-maps"),
};

config.watchFolders = [
  ...(config.watchFolders || []),
  path.resolve(__dirname, "shims"),
];

// Windows can terminate Metro transform workers under memory pressure.
// Keep worker count low to avoid random SIGTERM / OOM crashes during export.
if (isWindows) {
  config.maxWorkers = Number(process.env.EXPO_METRO_MAX_WORKERS || 1);
}

module.exports = config;
