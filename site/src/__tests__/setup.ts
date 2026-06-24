import { vi } from 'vitest';

vi.mock('../lib/supabase', () => {
  const createMockQueryBuilder = () => {
    const builder: Record<string, any> = {};
    const methods = [
      'select', 'insert', 'update', 'upsert', 'delete',
      'eq', 'neq', 'in', 'or', 'like', 'ilike',
      'order', 'limit', 'single', 'maybeSingle',
    ];
    methods.forEach((method) => {
      builder[method] = vi.fn().mockReturnValue(builder);
    });
    builder._resolvedValue = { data: null, error: null, count: null };
    builder.then = function (resolve: any) {
      return resolve(this._resolvedValue);
    };
    return builder;
  };

  const mockFrom = vi.fn().mockImplementation(() => createMockQueryBuilder());
  const mockRpc = vi.fn().mockResolvedValue({ data: null, error: null });

  const mockAuth = {
    getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
    signInWithPassword: vi.fn().mockResolvedValue({ data: {}, error: null }),
    signUp: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
    signOut: vi.fn().mockResolvedValue({ error: null }),
    onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
  };

  const mockStorage = {
    from: vi.fn().mockReturnValue({
      upload: vi.fn().mockResolvedValue({ error: null }),
      remove: vi.fn().mockResolvedValue({ error: null }),
      list: vi.fn().mockResolvedValue({ data: [], error: null }),
      getPublicUrl: vi.fn().mockReturnValue({ data: { publicUrl: 'https://example.com/storage/test' } }),
    }),
  };

  return {
    supabase: {
      from: mockFrom,
      rpc: mockRpc,
      auth: mockAuth,
      storage: mockStorage,
    },
  };
});
