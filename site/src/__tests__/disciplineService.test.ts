import { describe, it, expect, vi, beforeEach } from 'vitest';
import { disciplineService } from '../services/disciplineService';
import { supabase } from '../lib/supabase';

function mockSupabaseChain(resolvedValue: { data?: any; error?: any }) {
  const chain: Record<string, any> = {};
  const methods = [
    'select', 'insert', 'update', 'delete',
    'eq', 'in', 'or', 'order', 'limit',
    'single', 'maybeSingle',
  ];
  methods.forEach((m) => {
    chain[m] = vi.fn().mockReturnValue(chain);
  });
  chain.single = vi.fn().mockResolvedValue(resolvedValue);
  chain.eq = vi.fn().mockReturnValue(chain);
  chain.select = vi.fn().mockReturnValue(chain);
  chain.insert = vi.fn().mockReturnValue(chain);
  chain.update = vi.fn().mockReturnValue(chain);
  chain.delete = vi.fn().mockReturnValue(chain);
  chain.order = vi.fn().mockReturnValue(chain);
  return chain;
}

describe('disciplineService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getMyDisciplines', () => {
    it('fetches teacher disciplines directly', async () => {
      const mockDisciplines = [
        { id: 'd1', title: 'Disc 1', teacher_id: 'u1' },
        { id: 'd2', title: 'Disc 2', teacher_id: 'u1' },
      ];

      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.order = vi.fn().mockResolvedValue({ data: mockDisciplines, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await disciplineService.getMyDisciplines('u1', 'teacher');
      expect(supabase.from).toHaveBeenCalledWith('disciplines');
      expect(result).toEqual(mockDisciplines);
    });

    it('fetches admin disciplines same as teacher', async () => {
      const mockDisciplines = [{ id: 'd1', title: 'Disc 1', teacher_id: 'u1' }];

      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.order = vi.fn().mockResolvedValue({ data: mockDisciplines, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await disciplineService.getMyDisciplines('u1', 'admin');
      expect(result).toEqual(mockDisciplines);
    });

    it('fetches student disciplines via access table and deduplicates', async () => {
      const mockAccessData = [
        { discipline_id: 'd1', disciplines: { id: 'd1', title: 'Disc 1' } },
        { discipline_id: 'd1', disciplines: { id: 'd1', title: 'Disc 1' } },
        { discipline_id: 'd2', disciplines: { id: 'd2', title: 'Disc 2' } },
      ];

      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ data: mockAccessData, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await disciplineService.getMyDisciplines('u1', 'student');
      expect(supabase.from).toHaveBeenCalledWith('discipline_access');
      expect(result).toHaveLength(2);
    });

    it('filters out null disciplines from access data', async () => {
      const mockAccessData = [
        { discipline_id: 'd1', disciplines: { id: 'd1', title: 'Disc 1' } },
        { discipline_id: 'd2', disciplines: null },
      ];

      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ data: mockAccessData, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await disciplineService.getMyDisciplines('u1', 'student');
      expect(result).toHaveLength(1);
    });

    it('returns empty array when no access records', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ data: [], error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await disciplineService.getMyDisciplines('u1', 'student');
      expect(result).toEqual([]);
    });

    it('throws on teacher query error', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.order = vi.fn().mockResolvedValue({ data: null, error: new Error('Query failed') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(disciplineService.getMyDisciplines('u1', 'teacher')).rejects.toThrow('Query failed');
    });

    it('throws on student access query error', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ data: null, error: new Error('Access error') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(disciplineService.getMyDisciplines('u1', 'student')).rejects.toThrow('Access error');
    });
  });

  describe('createDiscipline', () => {
    it('creates discipline with provided data', async () => {
      const mockDiscipline = { id: 'd1', title: 'New Disc', description: 'Desc', teacher_id: 't1' };
      const chain = mockSupabaseChain({ data: mockDiscipline, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await disciplineService.createDiscipline(
        { title: 'New Disc', description: 'Desc' },
        't1'
      );
      expect(chain.insert).toHaveBeenCalledWith({
        title: 'New Disc',
        description: 'Desc',
        icon: null,
        teacher_id: 't1',
      });
      expect(result).toEqual(mockDiscipline);
    });

    it('creates discipline with icon', async () => {
      const mockDiscipline = { id: 'd1', title: 'New', description: 'D', icon: 'book', teacher_id: 't1' };
      const chain = mockSupabaseChain({ data: mockDiscipline, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await disciplineService.createDiscipline(
        { title: 'New', description: 'D', icon: 'book' },
        't1'
      );
      expect(chain.insert).toHaveBeenCalledWith(expect.objectContaining({ icon: 'book' }));
    });
  });

  describe('deleteDiscipline', () => {
    it('deletes discipline successfully', async () => {
      const chain: Record<string, any> = {};
      chain.delete = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(disciplineService.deleteDiscipline('d1')).resolves.toBeUndefined();
    });

    it('throws on delete error', async () => {
      const chain: Record<string, any> = {};
      chain.delete = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ error: new Error('Delete failed') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(disciplineService.deleteDiscipline('d1')).rejects.toThrow('Delete failed');
    });
  });

  describe('grantAccessToGroup', () => {
    it('throws when group has no students', async () => {
      let callCount = 0;
      vi.mocked(supabase.from).mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          const chain: Record<string, any> = {};
          chain.select = vi.fn().mockReturnValue(chain);
          chain.eq = vi.fn().mockReturnValue(chain);
          chain.then = (resolve: any) => resolve({ data: [], error: null });
          return chain as any;
        }
        return {} as any;
      });

      await expect(disciplineService.grantAccessToGroup('d1', 'g1')).rejects.toThrow('В группе нет студентов');
    });

    it('throws when all students already have access', async () => {
      let callCount = 0;
      vi.mocked(supabase.from).mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          // profiles query
          const chain: Record<string, any> = {};
          chain.select = vi.fn().mockReturnValue(chain);
          chain.eq = vi.fn().mockReturnValue(chain);
          chain.then = (resolve: any) => resolve({ data: [{ id: 's1' }, { id: 's2' }], error: null });
          return chain as any;
        } else if (callCount === 2) {
          // existing access query
          const chain: Record<string, any> = {};
          chain.select = vi.fn().mockReturnValue(chain);
          chain.eq = vi.fn().mockReturnValue(chain);
          chain.in = vi.fn().mockReturnValue(chain);
          chain.then = (resolve: any) => resolve({ data: [{ student_id: 's1' }, { student_id: 's2' }], error: null });
          return chain as any;
        }
        return {} as any;
      });

      await expect(disciplineService.grantAccessToGroup('d1', 'g1')).rejects.toThrow(
        'Все студенты группы уже имеют доступ'
      );
    });

    it('grants access to new students only', async () => {
      let callCount = 0;
      const mockInsert = vi.fn().mockResolvedValue({ error: null });
      vi.mocked(supabase.from).mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          const chain: Record<string, any> = {};
          chain.select = vi.fn().mockReturnValue(chain);
          chain.eq = vi.fn().mockReturnValue(chain);
          chain.then = (resolve: any) => resolve({ data: [{ id: 's1' }, { id: 's2' }, { id: 's3' }], error: null });
          return chain as any;
        } else if (callCount === 2) {
          const chain: Record<string, any> = {};
          chain.select = vi.fn().mockReturnValue(chain);
          chain.eq = vi.fn().mockReturnValue(chain);
          chain.in = vi.fn().mockReturnValue(chain);
          chain.then = (resolve: any) => resolve({ data: [{ student_id: 's1' }], error: null });
          return chain as any;
        } else {
          return { insert: mockInsert } as any;
        }
      });

      await disciplineService.grantAccessToGroup('d1', 'g1');
      expect(mockInsert).toHaveBeenCalledWith([
        { discipline_id: 'd1', student_id: 's2' },
        { discipline_id: 'd1', student_id: 's3' },
      ]);
    });
  });

  describe('grantAccessToStudent', () => {
    it('inserts access record', async () => {
      const chain: Record<string, any> = {};
      chain.insert = vi.fn().mockResolvedValue({ error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await disciplineService.grantAccessToStudent('d1', 's1');
      expect(chain.insert).toHaveBeenCalledWith({
        discipline_id: 'd1',
        student_id: 's1',
      });
    });
  });

  describe('getAccessList', () => {
    it('fetches access list with joins', async () => {
      const mockAccess = [
        { id: 'a1', student_id: 's1', group_id: null, profiles: { first_name: 'A' }, groups: null },
      ];
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ data: mockAccess, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await disciplineService.getAccessList('d1');
      expect(result).toEqual(mockAccess);
    });
  });
});
