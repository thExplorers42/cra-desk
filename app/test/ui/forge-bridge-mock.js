// Test double for @forge/bridge: invoke() answers from the test's fixture table.
const forge = () => globalThis.__forge || (globalThis.__forge = {});

export const invoke = async (name, payload) => forge().invoke(name, payload);
export const events = {
  emit: async (name, payload) => { (forge().emitted || (forge().emitted = {}))[name] = payload; },
  on: (name, fn) => {
    (forge().listeners || (forge().listeners = [])).push([name, fn]);
    return Promise.resolve({ unsubscribe() {} });
  },
};
export const view = { getContext: async () => forge().productContext, refresh: async () => {}, close: async () => {} };
export const router = { navigate: async () => {}, open: async () => {} };
export const showFlag = () => ({ close() {} });
export const requestJira = async () => ({ ok: true, status: 200, json: async () => ({}) });
