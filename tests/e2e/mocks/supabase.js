// Falešný Supabase klient pro e2e testy
export const isConfigured = true;
const ch = { on() { return ch; }, subscribe() { return ch; } };
export const supabase = {
  auth: { getSession: () => Promise.resolve({ data: { session: { user: { id: "m1" } } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut() {} },
  channel: () => ch, removeChannel() {},
};
