const { withDangerousMod, IOSConfig } = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

/**
 * Copies repo-root privacy-manifest.xcprivacy into the generated iOS target
 * as PrivacyInfo.xcprivacy (required for App Store Required Reason APIs).
 */
function withPrivacyManifest(config) {
  return withDangerousMod(config, [
    "ios",
    async (cfg) => {
      const projectRoot = cfg.modRequest.projectRoot;
      const platformRoot = cfg.modRequest.platformProjectRoot;
      const src = path.join(projectRoot, "privacy-manifest.xcprivacy");
      if (!fs.existsSync(src)) return cfg;

      const projectName = IOSConfig.XcodeUtils.getProjectName(platformRoot);
      const destDir = path.join(platformRoot, projectName);
      const dest = path.join(destDir, "PrivacyInfo.xcprivacy");
      fs.mkdirSync(destDir, { recursive: true });
      fs.copyFileSync(src, dest);
      return cfg;
    },
  ]);
}

module.exports = withPrivacyManifest;
