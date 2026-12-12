// Adds a build number from CI (BUILD_NUMBER = GitHub run number) so every
// release has a higher Android versionCode and installs over the previous one.
module.exports = ({ config }) => {
  const build = Number(process.env.BUILD_NUMBER || 1);
  return {
    ...config,
    version: `0.2.${build}`,
    android: { ...config.android, versionCode: build },
    ios: { ...config.ios, buildNumber: String(build) },
  };
};
