import { rpc } from './db';
export async function load() {
  const d = await rpc('get_snapshot', {});
  return d && d.payload ? d.payload : { history: [], roles: [] };
}
export const save = (payload) => rpc('publish_snapshot', { p_payload: payload });
