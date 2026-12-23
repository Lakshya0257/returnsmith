const responses = new Map<string, string>();

export const agentSession = {
  isRunning: (storeId: string) => responses.has(storeId),
  start: (storeId: string) => responses.set(storeId, ''),
  append: (storeId: string, text: string) => responses.set(storeId, (responses.get(storeId) ?? '') + text),
  response: (storeId: string) => responses.get(storeId) ?? '',
  finish: (storeId: string) => responses.delete(storeId),
};
