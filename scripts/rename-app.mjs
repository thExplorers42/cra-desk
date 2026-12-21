#!/usr/bin/env node
// Shows the registered app name (developer console, Connected apps, MCP consent screen); with a name, changes it.
// Usage: node scripts/rename-app.mjs ["New name"]   Credentials come from the context pack .env and are never printed.
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(readFileSync(new URL('../../../codegeist-context/.env', import.meta.url), 'utf8').split('\n')
  .map((l) => l.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)\s*$/)).filter(Boolean).map(([, k, v]) => [k, v.replace(/^['"]|['"]$/g, '')]));
const id = readFileSync(new URL('../app/manifest.yml', import.meta.url), 'utf8').match(/id: (ari:\S+)/)[1];
const gql = async (query, variables) => {
  const r = await fetch('https://api.atlassian.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', authorization: `Basic ${Buffer.from(`${env.FORGE_EMAIL}:${env.FORGE_API_TOKEN}`).toString('base64')}` },
    body: JSON.stringify({ query, variables }),
  });
  const j = await r.json();
  if (j.errors) throw new Error(j.errors.map((e) => e.message).join('; '));
  return j.data;
};
const show = async () => console.log((await gql('query CraApp($id: ID!) { app(id: $id) { name description distributionStatus privacyPolicy vendorName termsOfService } }', { id })).app);
await show();
if (process.argv[2]) {
  const r = await gql('mutation CraRename($input: UpdateAppDetailsInput!) { updateAppDetails(input: $input) { success errors { message } } }', { input: { appId: id, name: process.argv[2] } });
  console.log(r.updateAppDetails);
  await show();
}
