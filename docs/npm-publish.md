# Publishing to npm

Status on 2026-11-29: the four package names are free on npm. Nothing is published yet. Kane's Mac is not logged in to npm (`npm whoami` → ENEEDAUTH), so publishing is a manual step.

| Package | Nodes | Packed size (dry run) |
|---|---|---|
| `n8n-nodes-opendata-actors` | 10 | ~51 KB |
| `n8n-nodes-us-permits-licenses` | 1 | ~18 KB |
| `n8n-nodes-thomasnet-suppliers` | 1 | ~18 KB |
| `n8n-nodes-google-maps-leads-opendata` | 1 | ~18 KB |

## Recommended: GitHub Actions with provenance

n8n only verifies community nodes (the shield icon, installable on n8n Cloud) that were published from GitHub Actions with an npm provenance statement (required since 1 May 2026). The repo already has `.github/workflows/publish.yml`.

1. npm: create an **automation** (or granular, publish-only) token for the account that will own the packages: <https://www.npmjs.com/settings/~/tokens>.
2. GitHub: add it as a repository secret:
   ```bash
   gh secret set NPM_TOKEN --repo kaneliu120/n8n-nodes-opendata-actors
   ```
3. Run the workflow once per package:
   ```bash
   gh workflow run publish.yml --repo kaneliu120/n8n-nodes-opendata-actors -f package=n8n-nodes-opendata-actors -f version=0.1.0
   gh workflow run publish.yml --repo kaneliu120/n8n-nodes-opendata-actors -f package=n8n-nodes-us-permits-licenses -f version=0.1.0
   gh workflow run publish.yml --repo kaneliu120/n8n-nodes-opendata-actors -f package=n8n-nodes-thomasnet-suppliers -f version=0.1.0
   gh workflow run publish.yml --repo kaneliu120/n8n-nodes-opendata-actors -f package=n8n-nodes-google-maps-leads-opendata -f version=0.1.0
   gh run list --repo kaneliu120/n8n-nodes-opendata-actors --workflow publish.yml --limit 4
   ```
4. Check: `npm view n8n-nodes-opendata-actors version` and the "Provenance" badge on the npm page.
5. Optional, after the first publish: switch each package to npm **Trusted Publishing** (npm → package → Settings → Trusted publishers → GitHub Actions, workflow `publish.yml`) and delete the token.

The workflow sets `RELEASE_MODE=true` because each package's `prepublishOnly` runs `n8n-node prerelease`, which blocks plain `npm publish` otherwise.

## Fallback: publish from a machine (no provenance, not verifiable)

Only for a quick self-hosted test. Run on ns515786, not on the Mac:

```bash
cd /home/debian/work/n8n-ecosystem/n8n-nodes-opendata-actors
npm login
npm run verify
for p in n8n-nodes-opendata-actors n8n-nodes-us-permits-licenses n8n-nodes-thomasnet-suppliers n8n-nodes-google-maps-leads-opendata; do
  RELEASE_MODE=true npm publish --access public --workspace "$p"
done
```

## After publishing

1. Install in a real n8n (self-hosted: Settings → Community Nodes → Install → package name), run each node once with `maxResults` 3, and note the n8n version.
2. Submit `n8n-nodes-opendata-actors` for verification at <https://creators.n8n.io> (review takes up to four weeks).
3. Bump versions with `-f version=0.1.1` etc.; the generator writes the version into every `package.json`.
