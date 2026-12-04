#!/usr/bin/env node

// src/constants.ts
var LOOMY_PLUGIN_NAME = "dsh-connect-loomy";
var LOOMY_CATALOG_TTL_MS = 10 * 6e4;

// src/bin.ts
var args = process.argv.slice(2);
function help() {
  console.log(`${LOOMY_PLUGIN_NAME} \u2014 Loomy (Xunfei) connector for agent platform

Usage:
  dsh-connect-loomy [command]

Commands:
  help              Show this help
  version           Print the plugin version

This plugin is configured from the DSH/agent platform settings UI.
`);
}
switch (args[0] || "help") {
  case "help":
  case "-h":
  case "--help":
    help();
    break;
  case "version":
  case "-v":
  case "--version":
    console.log("1.0.1");
    break;
  default:
    console.error("Unknown command: " + args[0]);
    help();
    process.exitCode = 1;
}
