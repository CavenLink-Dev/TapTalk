module.exports = ({ config }) => {
  const plugins = Array.isArray(config.plugins) ? [...config.plugins] : [];
  const hasSentryBuildEnv =
    Boolean(process.env.SENTRY_ORG) && Boolean(process.env.SENTRY_PROJECT);

  // Keep Sentry plugin for build pipelines where SENTRY_ORG/SENTRY_PROJECT exist.
  // Skip it in local Expo start sessions to avoid noisy warnings.
  const filteredPlugins = plugins.filter((pluginEntry) => {
    if (typeof pluginEntry === "string") {
      if (pluginEntry === "@sentry/react-native/expo") return hasSentryBuildEnv;
      return true;
    }
    if (
      Array.isArray(pluginEntry) &&
      pluginEntry[0] === "@sentry/react-native/expo"
    ) {
      return hasSentryBuildEnv;
    }
    return true;
  });

  const hasDateTimePickerPlugin = filteredPlugins.some((pluginEntry) => {
    if (typeof pluginEntry === "string") {
      return pluginEntry === "@react-native-community/datetimepicker";
    }
    return (
      Array.isArray(pluginEntry) &&
      pluginEntry[0] === "@react-native-community/datetimepicker"
    );
  });
  if (!hasDateTimePickerPlugin) {
    filteredPlugins.push("@react-native-community/datetimepicker");
  }

  return {
    ...config,
    plugins: filteredPlugins,
  };
};
