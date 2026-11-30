#!/usr/bin/env node
//#region src/constants.ts
const LOOMY_PLUGIN_NAME = "dsh-connect-loomy";

//#endregion
//#region src/bin.ts
const args = process.argv.slice(2);
function help() {
	console.log(`${LOOMY_PLUGIN_NAME} — Loomy (Xunfei) connector for agent platform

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
		console.log("1.0.0");
		break;
	default:
		console.error("Unknown command: " + args[0]);
		help();
		process.exitCode = 1;
}

//#endregion
export {  };