// Temporary spike: can a Forge app reach the Assets REST API through requestJira?
import api, { route } from '@forge/api';
import Resolver from '@forge/resolver';

async function probe(requester) {
  const out = {};
  const ws = await requester.requestJira(route`/rest/servicedeskapi/assets/workspace`);
  const wsText = await ws.text();
  out.workspace = { status: ws.status, body: wsText.slice(0, 200) };
  let wsId = null;
  try { wsId = JSON.parse(wsText).values[0].workspaceId; } catch (e) { /* ignore */ }
  if (wsId) {
    const r = await requester.requestJira(route`/jsm/assets/workspace/${wsId}/v1/objectschema/list`);
    out.schemas = { status: r.status, body: (await r.text()).slice(0, 200) };
  }
  return out;
}

export const spike = async () => {
  const out = await probe(api.asApp());
  console.log('spike asApp', JSON.stringify(out));
  return { statusCode: 200, headers: { 'Content-Type': ['application/json'] }, body: JSON.stringify(out) };
};

const resolver = new Resolver();
resolver.define('probe', async () => {
  const asUser = await probe(api.asUser()).catch((e) => ({ error: String(e) }));
  const asApp = await probe(api.asApp()).catch((e) => ({ error: String(e) }));
  console.log('spike resolver', JSON.stringify({ asUser, asApp }));
  return { asUser, asApp };
});
export const handler = resolver.getDefinitions();
