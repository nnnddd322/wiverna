import { describe, it, expect, vi, beforeEach } from 'vitest';
import { lectureService } from '../services/lectureService';
import { supabase } from '../lib/supabase';

function mockSupabaseChain(resolvedValue: { data?: any; error?: any; count?: any }) {
  const chain: Record<string, any> = {};
  const methods = [
    'select', 'insert', 'update', 'delete',
    'eq', 'order', 'single',
  ];
  methods.forEach((m) => {
    chain[m] = vi.fn().mockReturnValue(chain);
  });
  chain.single = vi.fn().mockResolvedValue(resolvedValue);
  return chain;
}

describe('lectureService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getLecturesByDiscipline', () => {
    function createThenableChain(resolvedValue: { data?: any; error?: any }) {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.order = vi.fn().mockReturnValue(chain);
      chain.then = function (resolve: any) {
        return Promise.resolve(resolve(resolvedValue));
      };
      return chain;
    }

    it('fetches published lectures by default', async () => {
      const mockLectures = [
        { id: 'l1', title: 'Lec 1', discipline_id: 'd1', status: 'published' },
      ];
      const chain = createThenableChain({ data: mockLectures, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await lectureService.getLecturesByDiscipline('d1');
      expect(supabase.from).toHaveBeenCalledWith('lectures');
      expect(chain.eq).toHaveBeenCalledWith('discipline_id', 'd1');
      expect(chain.eq).toHaveBeenCalledWith('status', 'published');
      expect(chain.order).toHaveBeenCalledWith('order_index', { ascending: true });
      expect(result).toEqual(mockLectures);
    });

    it('includes unpublished when requested', async () => {
      const mockLectures = [
        { id: 'l1', title: 'Lec 1', status: 'published' },
        { id: 'l2', title: 'Lec 2', status: 'draft' },
      ];
      const chain = createThenableChain({ data: mockLectures, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await lectureService.getLecturesByDiscipline('d1', true);
      const eqCalls = chain.eq.mock.calls;
      const statusCalls = eqCalls.filter((c: any[]) => c[0] === 'status');
      expect(statusCalls).toHaveLength(0);
      expect(result).toEqual(mockLectures);
    });

    it('returns empty array when data is null', async () => {
      const chain = createThenableChain({ data: null, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await lectureService.getLecturesByDiscipline('d1');
      expect(result).toEqual([]);
    });

    it('throws on error', async () => {
      const chain = createThenableChain({ data: null, error: new Error('Failed') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(lectureService.getLecturesByDiscipline('d1')).rejects.toThrow('Failed');
    });
  });

  describe('getLectureById', () => {
    it('returns lecture by id', async () => {
      const mockLecture = { id: 'l1', title: 'Test Lecture' };
      const chain = mockSupabaseChain({ data: mockLecture, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await lectureService.getLectureById('l1');
      expect(chain.eq).toHaveBeenCalledWith('id', 'l1');
      expect(result).toEqual(mockLecture);
    });

    it('throws when not found', async () => {
      const chain = mockSupabaseChain({ data: null, error: new Error('Not found') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(lectureService.getLectureById('l1')).rejects.toThrow('Not found');
    });
  });

  describe('createLecture', () => {
    it('creates lecture with defaults', async () => {
      const mockLecture = { id: 'l1', title: 'New', type: 'article', status: 'published', order_index: 0 };
      const chain = mockSupabaseChain({ data: mockLecture, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await lectureService.createLecture({
        discipline_id: 'd1',
        title: 'New',
        type: 'article',
      });
      expect(chain.insert).toHaveBeenCalledWith({
        discipline_id: 'd1',
        title: 'New',
        type: 'article',
        content: null,
        status: 'published',
        order_index: 0,
      });
      expect(result).toEqual(mockLecture);
    });

    it('creates lecture with custom values', async () => {
      const mockLecture = { id: 'l1', title: 'Custom', type: 'test', status: 'draft', order_index: 5 };
      const chain = mockSupabaseChain({ data: mockLecture, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await lectureService.createLecture({
        discipline_id: 'd1',
        title: 'Custom',
        type: 'test',
        content: { text: 'hello' },
        status: 'draft',
        order_index: 5,
      });
      expect(chain.insert).toHaveBeenCalledWith({
        discipline_id: 'd1',
        title: 'Custom',
        type: 'test',
        content: { text: 'hello' },
        status: 'draft',
        order_index: 5,
      });
    });
  });

  describe('publishLecture / unpublishLecture', () => {
    it('publishLecture calls updateLecture with published status', async () => {
      const spy = vi.spyOn(lectureService, 'updateLecture').mockResolvedValue({} as any);
      await lectureService.publishLecture('l1');
      expect(spy).toHaveBeenCalledWith('l1', { status: 'published' });
      spy.mockRestore();
    });

    it('unpublishLecture calls updateLecture with draft status', async () => {
      const spy = vi.spyOn(lectureService, 'updateLecture').mockResolvedValue({} as any);
      await lectureService.unpublishLecture('l1');
      expect(spy).toHaveBeenCalledWith('l1', { status: 'draft' });
      spy.mockRestore();
    });
  });

  describe('deleteLecture', () => {
    it('deletes lecture', async () => {
      const chain: Record<string, any> = {};
      chain.delete = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(lectureService.deleteLecture('l1')).resolves.toBeUndefined();
    });

    it('throws on error', async () => {
      const chain: Record<string, any> = {};
      chain.delete = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ error: new Error('Delete failed') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(lectureService.deleteLecture('l1')).rejects.toThrow('Delete failed');
    });
  });

  describe('reorderLectures', () => {
    it('updates order_index for each lecture', async () => {
      const spy = vi.spyOn(lectureService, 'updateLecture').mockResolvedValue({} as any);
      await lectureService.reorderLectures(['l3', 'l1', 'l2']);
      expect(spy).toHaveBeenCalledTimes(3);
      expect(spy).toHaveBeenCalledWith('l3', { order_index: 0 });
      expect(spy).toHaveBeenCalledWith('l1', { order_index: 1 });
      expect(spy).toHaveBeenCalledWith('l2', { order_index: 2 });
      spy.mockRestore();
    });

    it('handles empty array', async () => {
      const spy = vi.spyOn(lectureService, 'updateLecture').mockResolvedValue({} as any);
      await lectureService.reorderLectures([]);
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    });
  });

  describe('getLectureCount', () => {
    it('returns count of published lectures', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      // The last .eq resolves
      let eqCount = 0;
      chain.eq = vi.fn().mockImplementation(() => {
        eqCount++;
        if (eqCount >= 2) {
          return Promise.resolve({ count: 5, error: null });
        }
        return chain;
      });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await lectureService.getLectureCount('d1');
      expect(result).toBe(5);
    });

    it('returns 0 when count is null', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      let eqCount = 0;
      chain.eq = vi.fn().mockImplementation(() => {
        eqCount++;
        if (eqCount >= 2) {
          return Promise.resolve({ count: null, error: null });
        }
        return chain;
      });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await lectureService.getLectureCount('d1');
      expect(result).toBe(0);
    });
  });
});
