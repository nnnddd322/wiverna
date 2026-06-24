import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testService, Question } from '../services/testService';
import { supabase } from '../lib/supabase';

function mockSupabaseChain(resolvedValue: { data?: any; error?: any }) {
  const chain: Record<string, any> = {};
  const methods = ['select', 'insert', 'update', 'delete', 'eq', 'maybeSingle', 'single'];
  methods.forEach((m) => {
    chain[m] = vi.fn().mockReturnValue(chain);
  });
  chain.maybeSingle = vi.fn().mockResolvedValue(resolvedValue);
  chain.single = vi.fn().mockResolvedValue(resolvedValue);
  chain.eq = vi.fn().mockReturnValue(chain);
  chain.select = vi.fn().mockReturnValue(chain);
  chain.insert = vi.fn().mockReturnValue(chain);
  chain.update = vi.fn().mockReturnValue(chain);
  chain.delete = vi.fn().mockReturnValue(chain);
  return chain;
}

describe('testService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('checkAnswers', () => {
    const questions: Question[] = [
      { id: 'q1', question: 'Q1?', options: ['A', 'B', 'C'], correctAnswer: 0 },
      { id: 'q2', question: 'Q2?', options: ['A', 'B', 'C'], correctAnswer: 1 },
      { id: 'q3', question: 'Q3?', options: ['A', 'B', 'C'], correctAnswer: 2 },
    ];

    it('returns 100% score when all answers are correct', () => {
      const result = testService.checkAnswers(questions, { q1: 0, q2: 1, q3: 2 });
      expect(result.score).toBe(100);
      expect(result.correctCount).toBe(3);
      expect(result.totalQuestions).toBe(3);
      expect(result.results).toEqual({ q1: true, q2: true, q3: true });
    });

    it('returns 0% score when all answers are wrong', () => {
      const result = testService.checkAnswers(questions, { q1: 2, q2: 0, q3: 1 });
      expect(result.score).toBe(0);
      expect(result.correctCount).toBe(0);
      expect(result.totalQuestions).toBe(3);
      expect(result.results).toEqual({ q1: false, q2: false, q3: false });
    });

    it('returns partial score for mixed answers', () => {
      const result = testService.checkAnswers(questions, { q1: 0, q2: 0, q3: 2 });
      expect(result.score).toBe(67);
      expect(result.correctCount).toBe(2);
      expect(result.totalQuestions).toBe(3);
      expect(result.results).toEqual({ q1: true, q2: false, q3: true });
    });

    it('handles single question', () => {
      const single: Question[] = [
        { id: 'q1', question: 'Q?', options: ['A', 'B'], correctAnswer: 1 },
      ];
      const result = testService.checkAnswers(single, { q1: 1 });
      expect(result.score).toBe(100);
      expect(result.correctCount).toBe(1);
    });

    it('treats missing answers as incorrect', () => {
      const result = testService.checkAnswers(questions, {});
      expect(result.score).toBe(0);
      expect(result.correctCount).toBe(0);
      expect(result.results).toEqual({ q1: false, q2: false, q3: false });
    });

    it('rounds score correctly', () => {
      const twoQ: Question[] = [
        { id: 'q1', question: 'Q1?', options: ['A', 'B'], correctAnswer: 0 },
        { id: 'q2', question: 'Q2?', options: ['A', 'B'], correctAnswer: 0 },
        { id: 'q3', question: 'Q3?', options: ['A', 'B'], correctAnswer: 0 },
      ];
      const result = testService.checkAnswers(twoQ, { q1: 0, q2: 1, q3: 1 });
      expect(result.score).toBe(33);
    });
  });

  describe('getTestByLectureId', () => {
    it('returns test data on success', async () => {
      const mockTest = { id: 't1', lecture_id: 'l1', questions: [] };
      const chain = mockSupabaseChain({ data: mockTest, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await testService.getTestByLectureId('l1');
      expect(supabase.from).toHaveBeenCalledWith('tests');
      expect(chain.select).toHaveBeenCalledWith('*');
      expect(chain.eq).toHaveBeenCalledWith('lecture_id', 'l1');
      expect(result).toEqual(mockTest);
    });

    it('returns null when no test exists', async () => {
      const chain = mockSupabaseChain({ data: null, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await testService.getTestByLectureId('l1');
      expect(result).toBeNull();
    });

    it('throws on error', async () => {
      const chain = mockSupabaseChain({ data: null, error: new Error('DB error') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(testService.getTestByLectureId('l1')).rejects.toThrow('DB error');
    });
  });

  describe('createTest', () => {
    it('creates test and returns data', async () => {
      const questions: Question[] = [
        { id: 'q1', question: 'Q?', options: ['A', 'B'], correctAnswer: 0 },
      ];
      const mockCreated = { id: 't1', lecture_id: 'l1', questions };
      const chain = mockSupabaseChain({ data: mockCreated, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await testService.createTest('l1', questions);
      expect(supabase.from).toHaveBeenCalledWith('tests');
      expect(chain.insert).toHaveBeenCalledWith({ lecture_id: 'l1', questions });
      expect(result).toEqual(mockCreated);
    });

    it('throws on insert error', async () => {
      const chain = mockSupabaseChain({ data: null, error: new Error('Insert failed') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(testService.createTest('l1', [])).rejects.toThrow('Insert failed');
    });
  });

  describe('updateTest', () => {
    it('updates test questions', async () => {
      const questions: Question[] = [
        { id: 'q1', question: 'Updated?', options: ['X', 'Y'], correctAnswer: 1 },
      ];
      const mockUpdated = { id: 't1', lecture_id: 'l1', questions };
      const chain = mockSupabaseChain({ data: mockUpdated, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await testService.updateTest('t1', questions);
      expect(chain.update).toHaveBeenCalledWith({ questions });
      expect(chain.eq).toHaveBeenCalledWith('id', 't1');
      expect(result).toEqual(mockUpdated);
    });

    it('throws on update error', async () => {
      const chain = mockSupabaseChain({ data: null, error: new Error('Update failed') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(testService.updateTest('t1', [])).rejects.toThrow('Update failed');
    });
  });

  describe('deleteTest', () => {
    it('deletes test without error', async () => {
      const chain: Record<string, any> = {};
      chain.delete = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(testService.deleteTest('t1')).resolves.toBeUndefined();
      expect(supabase.from).toHaveBeenCalledWith('tests');
      expect(chain.delete).toHaveBeenCalled();
      expect(chain.eq).toHaveBeenCalledWith('id', 't1');
    });

    it('throws on delete error', async () => {
      const chain: Record<string, any> = {};
      chain.delete = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ error: new Error('Delete failed') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(testService.deleteTest('t1')).rejects.toThrow('Delete failed');
    });
  });
});
