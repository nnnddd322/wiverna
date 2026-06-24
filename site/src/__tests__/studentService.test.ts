import { describe, it, expect, vi, beforeEach } from 'vitest';
import { studentService } from '../services/studentService';
import { supabase } from '../lib/supabase';

describe('studentService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('searchStudents', () => {
    it('searches by name and email with ilike filter', async () => {
      const mockStudents = [
        { id: 's1', first_name: 'Ivan', last_name: 'Ivanov', email: 'ivan@test.com', group_id: 'g1' },
      ];
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.or = vi.fn().mockReturnValue(chain);
      chain.order = vi.fn().mockReturnValue(chain);
      chain.limit = vi.fn().mockResolvedValue({ data: mockStudents, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await studentService.searchStudents('ivan');
      expect(supabase.from).toHaveBeenCalledWith('profiles');
      expect(chain.select).toHaveBeenCalledWith('id, first_name, last_name, email, group_id');
      expect(chain.eq).toHaveBeenCalledWith('role', 'student');
      expect(chain.or).toHaveBeenCalledWith(
        'first_name.ilike.%ivan%,last_name.ilike.%ivan%,email.ilike.%ivan%'
      );
      expect(chain.order).toHaveBeenCalledWith('last_name');
      expect(chain.limit).toHaveBeenCalledWith(20);
      expect(result).toEqual(mockStudents);
    });

    it('returns empty array when no matches', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.or = vi.fn().mockReturnValue(chain);
      chain.order = vi.fn().mockReturnValue(chain);
      chain.limit = vi.fn().mockResolvedValue({ data: [], error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await studentService.searchStudents('nonexistent');
      expect(result).toEqual([]);
    });

    it('throws on error', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.or = vi.fn().mockReturnValue(chain);
      chain.order = vi.fn().mockReturnValue(chain);
      chain.limit = vi.fn().mockResolvedValue({ data: null, error: new Error('Search failed') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(studentService.searchStudents('test')).rejects.toThrow('Search failed');
    });
  });

  describe('getStudentById', () => {
    it('returns student profile', async () => {
      const mockStudent = {
        id: 's1', first_name: 'Ivan', last_name: 'Ivanov',
        email: 'ivan@test.com', group_id: 'g1',
      };
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.single = vi.fn().mockResolvedValue({ data: mockStudent, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await studentService.getStudentById('s1');
      expect(chain.eq).toHaveBeenCalledWith('id', 's1');
      expect(chain.eq).toHaveBeenCalledWith('role', 'student');
      expect(result).toEqual(mockStudent);
    });

    it('throws when not found', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.single = vi.fn().mockResolvedValue({ data: null, error: new Error('Not found') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(studentService.getStudentById('s1')).rejects.toThrow('Not found');
    });
  });
});
