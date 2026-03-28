const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

const defaultBlockList = config.resolver.blockList;
const extraExclusions = [/\.local\/state\/.*/, /\.local\/skills\/\.tmp.*/];

if (defaultBlockList) {
  if (Array.isArray(defaultBlockList)) {
    config.resolver.blockList = [...defaultBlockList, ...extraExclusions];
  } else {
    config.resolver.blockList = [defaultBlockList, ...extraExclusions];
  }
} else {
  config.resolver.blockList = extraExclusions;
}

module.exports = config;
