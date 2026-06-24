import { describe, it, expect, vi, beforeEach } from 'vitest';
import { progressService } from '../services/progressService';
import { supabase } from '../lib/supabase';

function mockSupabaseChain(resolvedValue: { data?: any; error?: any; count?: any }) {
  const chain: Record<string, any> = {};
  const methods = [
    'select', 'insert', 'update', 'delete',
    'eq', 'neq', 'in', 'or',
    'order', 'limit', 'single', 'maybeSingle',
  ];
  methods.forEach((m) => {
    chain[m] = vi.fn().mockReturnValue(chain);
  });

  // Terminal methods resolve
  chain.maybeSingle = vi.fn().mockResolvedValue(resolvedValue);
  chain.single = vi.fn().mockResolvedValue(resolvedValue);

  // Non-terminal methods return the chain
  chain.eq = vi.fn().mockReturnValue(chain);
  chain.in = vi.fn().mockReturnValue(chain);
  chain.select = vi.fn().mockReturnValue(chain);
  chain.insert = vi.fn().mockReturnValue(chain);
  chain.update = vi.fn().mockReturnValue(chain);
  chain.order = vi.fn().mockReturnValue(chain);

  return chain;
}

describe('progressService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getStudentProgress', () => {
    it('returns progress record when found', async () => {
      const mockProgress = { id: 'p1', student_id: 's1', lecture_id: 'l1', completed: true };
      const chain = mockSupabaseChain({ data: mockProgress, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await progressService.getStudentProgress('s1', 'l1');
      expect(supabase.from).toHaveBeenCalledWith('student_progress');
      expect(chain.select).toHaveBeenCalledWith('*');
      expect(chain.eq).toHaveBeenCalledWith('student_id', 's1');
      expect(chain.eq).toHaveBeenCalledWith('lecture_id', 'l1');
      expect(result).toEqual(mockProgress);
    });

    it('returns null when no progress exists', async () => {
      const chain = mockSupabaseChain({ data: null, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await progressService.getStudentProgress('s1', 'l1');
      expect(result).toBeNull();
    });

    it('throws on error', async () => {
      const chain = mockSupabaseChain({ data: null, error: new Error('DB error') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(progressService.getStudentProgress('s1', 'l1')).rejects.toThrow('DB error');
    });
  });

  describe('getStudentProgressByDiscipline', () => {
    it('filters progress by discipline_id from joined lectures', async () => {
      const mockData = [
        { id: 'p1', student_id: 's1', lectures: { id: 'l1', discipline_id: 'd1', type: 'article' } },
        { id: 'p2', student_id: 's1', lectures: { id: 'l2', discipline_id: 'd2', type: 'test' } },
        { id: 'p3', student_id: 's1', lectures: { id: 'l3', discipline_id: 'd1', type: 'presentation' } },
      ];

      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ data: mockData, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await progressService.getStudentProgressByDiscipline('s1', 'd1');
      expect(result).toHaveLength(2);
      expect(result[0].lectures.discipline_id).toBe('d1');
      expect(result[1].lectures.discipline_id).toBe('d1');
    });

    it('returns empty array when no progress exists', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ data: [], error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await progressService.getStudentProgressByDiscipline('s1', 'd1');
      expect(result).toEqual([]);
    });

    it('returns empty array when data is null', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ data: null, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await progressService.getStudentProgressByDiscipline('s1', 'd1');
      expect(result).toEqual([]);
    });

    it('throws on error', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ data: null, error: new Error('DB error') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(progressService.getStudentProgressByDiscipline('s1', 'd1')).rejects.toThrow('DB error');
    });
  });

  describe('getDisciplineProgress', () => {
    it('calculates progress percentage correctly', async () => {
      const lectureIds = [{ id: 'l1' }, { id: 'l2' }, { id: 'l3' }, { id: 'l4' }];
      const completedProgress = [{ id: 'p1' }, { id: 'p2' }];

      let callCount = 0;
      vi.mocked(supabase.from).mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          // First call: lectures query
          const chain: Record<string, any> = {};
          chain.select = vi.fn().mockReturnValue(chain);
          chain.eq = vi.fn().mockReturnValue(chain);
          chain.then = (resolve: any) => resolve({ data: lectureIds, error: null });
          return chain as any;
        } else {
          // Second call: progress query
          const chain: Record<string, any> = {};
          chain.select = vi.fn().mockReturnValue(chain);
          chain.eq = vi.fn().mockReturnValue(chain);
          chain.in = vi.fn().mockReturnValue(chain);
          chain.then = (resolve: any) => resolve({ data: completedProgress, error: null });
          return chain as any;
        }
      });

      const result = await progressService.getDisciplineProgress('s1', 'd1');
      expect(result.totalLectures).toBe(4);
      expect(result.completedLectures).toBe(2);
      expect(result.progressPercentage).toBe(50);
    });

    it('returns zero progress when no lectures exist', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.then = (resolve: any) => resolve({ data: [], error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await progressService.getDisciplineProgress('s1', 'd1');
      expect(result.totalLectures).toBe(0);
      expect(result.completedLectures).toBe(0);
      expect(result.progressPercentage).toBe(0);
    });

    it('returns 100% when all lectures completed', async () => {
      const lectureIds = [{ id: 'l1' }, { id: 'l2' }];
      const completedProgress = [{ id: 'p1' }, { id: 'p2' }];

      let callCount = 0;
      vi.mocked(supabase.from).mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          const chain: Record<string, any> = {};
          chain.select = vi.fn().mockReturnValue(chain);
          chain.eq = vi.fn().mockReturnValue(chain);
          chain.then = (resolve: any) => resolve({ data: lectureIds, error: null });
          return chain as any;
        } else {
          const chain: Record<string, any> = {};
          chain.select = vi.fn().mockReturnValue(chain);
          chain.eq = vi.fn().mockReturnValue(chain);
          chain.in = vi.fn().mockReturnValue(chain);
          chain.then = (resolve: any) => resolve({ data: completedProgress, error: null });
          return chain as any;
        }
      });

      const result = await progressService.getDisciplineProgress('s1', 'd1');
      expect(result.totalLectures).toBe(2);
      expect(result.completedLectures).toBe(2);
      expect(result.progressPercentage).toBe(100);
    });

    it('throws when lectures query fails', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.then = (resolve: any) => resolve({ data: null, error: new Error('Query failed') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(progressService.getDisciplineProgress('s1', 'd1')).rejects.toThrow('Query failed');
    });
  });

  describe('saveTestResult', () => {
    it('delegates to markLectureCompleted with score', async () => {
      const spy = vi.spyOn(progressService, 'markLectureCompleted').mockResolvedValue({} as any);
      await progressService.saveTestResult('s1', 'l1', 85);
      expect(spy).toHaveBeenCalledWith('s1', 'l1', 85);
      spy.mockRestore();
    });
  });
});
