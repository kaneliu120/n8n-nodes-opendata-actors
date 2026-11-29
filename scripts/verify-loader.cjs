// Loads each packed package with n8n's own PackageDirectoryLoader, the class
// n8n uses for installed community packages.
const path = require('node:path');
const fs = require('node:fs');
const core = require('n8n-core');
(async () => {
	const root = path.join(__dirname, 'pkgs');
	let failed = 0;
	for (const name of fs.readdirSync(root)) {
		const dir = path.join(root, name, 'package');
		try {
			const loader = new core.PackageDirectoryLoader(dir);
			await loader.loadAll();
			const nodes = loader.types.nodes.map((n) => `${n.name}${n.usableAsTool ? ' [tool]' : ''}`);
			const creds = loader.types.credentials.map((c) => c.name);
			const knownNodes = Object.keys(loader.known.nodes);
			const hasCap = loader.types.nodes.every((n) => n.properties.some((p) => p.name === 'maxTotalChargeUsd'));
			const iconsOk = loader.types.nodes.every((n) => n.iconUrl && n.iconUrl.light && n.iconUrl.dark);
			console.log(JSON.stringify({ package: loader.packageName, nodes, creds, knownNodes: knownNodes.length, hasCap, iconsOk }));
			if (!nodes.length || !creds.includes('apifyApi') || !hasCap || !iconsOk) failed++;
		} catch (error) {
			failed++;
			console.log(`LOAD FAILED ${name}: ${error.stack}`);
		}
	}
	console.log(failed ? `FAILED ${failed}` : 'ALL PACKAGES LOADED');
	process.exit(failed ? 1 : 0);
})();
