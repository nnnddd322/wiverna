import { describe, it, expect, vi, beforeEach } from 'vitest';
import { groupService } from '../services/groupService';
import { supabase } from '../lib/supabase';

describe('groupService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getAllGroups', () => {
    it('returns ordered groups', async () => {
      const mockGroups = [
        { id: 'g1', name: 'Group A', created_at: '', updated_at: '' },
        { id: 'g2', name: 'Group B', created_at: '', updated_at: '' },
      ];
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.order = vi.fn().mockResolvedValue({ data: mockGroups, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await groupService.getAllGroups();
      expect(supabase.from).toHaveBeenCalledWith('groups');
      expect(chain.order).toHaveBeenCalledWith('name');
      expect(result).toEqual(mockGroups);
    });

    it('throws on error', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.order = vi.fn().mockResolvedValue({ data: null, error: new Error('Failed') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(groupService.getAllGroups()).rejects.toThrow('Failed');
    });
  });

  describe('createGroup', () => {
    it('creates group and returns data', async () => {
      const mockGroup = { id: 'g1', name: 'New Group' };
      const chain: Record<string, any> = {};
      chain.insert = vi.fn().mockReturnValue(chain);
      chain.select = vi.fn().mockReturnValue(chain);
      chain.single = vi.fn().mockResolvedValue({ data: mockGroup, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await groupService.createGroup('New Group');
      expect(chain.insert).toHaveBeenCalledWith({ name: 'New Group' });
      expect(result).toEqual(mockGroup);
    });

    it('throws on insert error', async () => {
      const chain: Record<string, any> = {};
      chain.insert = vi.fn().mockReturnValue(chain);
      chain.select = vi.fn().mockReturnValue(chain);
      chain.single = vi.fn().mockResolvedValue({ data: null, error: new Error('Duplicate') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(groupService.createGroup('Dup')).rejects.toThrow('Duplicate');
    });
  });

  describe('updateGroup', () => {
    it('updates group name', async () => {
      const mockGroup = { id: 'g1', name: 'Updated' };
      const chain: Record<string, any> = {};
      chain.update = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.select = vi.fn().mockReturnValue(chain);
      chain.single = vi.fn().mockResolvedValue({ data: mockGroup, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await groupService.updateGroup('g1', 'Updated');
      expect(chain.update).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Updated' })
      );
      expect(result).toEqual(mockGroup);
    });

    it('includes updated_at timestamp', async () => {
      const chain: Record<string, any> = {};
      chain.update = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.select = vi.fn().mockReturnValue(chain);
      chain.single = vi.fn().mockResolvedValue({ data: {}, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await groupService.updateGroup('g1', 'Test');
      const updateCall = chain.update.mock.calls[0][0];
      expect(updateCall).toHaveProperty('updated_at');
      expect(typeof updateCall.updated_at).toBe('string');
    });
  });

  describe('deleteGroup', () => {
    it('deletes group when no students', async () => {
      let callCount = 0;
      vi.mocked(supabase.from).mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          const chain: Record<string, any> = {};
          chain.select = vi.fn().mockReturnValue(chain);
          chain.eq = vi.fn().mockReturnValue(chain);
          chain.limit = vi.fn().mockResolvedValue({ data: [], error: null });
          return chain as any;
        } else {
          const chain: Record<string, any> = {};
          chain.delete = vi.fn().mockReturnValue(chain);
          chain.eq = vi.fn().mockResolvedValue({ error: null });
          return chain as any;
        }
      });

      await expect(groupService.deleteGroup('g1')).resolves.toBeUndefined();
    });

    it('throws when group has students', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.limit = vi.fn().mockResolvedValue({ data: [{ id: 's1' }], error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(groupService.deleteGroup('g1')).rejects.toThrow(
        'Невозможно удалить группу, в которой есть студенты'
      );
    });

    it('throws on check error', async () => {
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.limit = vi.fn().mockResolvedValue({ data: null, error: new Error('Check error') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(groupService.deleteGroup('g1')).rejects.toThrow('Check error');
    });
  });

  describe('getStudentsByGroup', () => {
    it('returns students ordered by last name', async () => {
      const mockStudents = [
        { id: 's1', first_name: 'A', last_name: 'Ivanov', email: 'a@test.com' },
      ];
      const chain: Record<string, any> = {};
      chain.select = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockReturnValue(chain);
      chain.order = vi.fn().mockResolvedValue({ data: mockStudents, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await groupService.getStudentsByGroup('g1');
      expect(supabase.from).toHaveBeenCalledWith('profiles');
      expect(chain.eq).toHaveBeenCalledWith('group_id', 'g1');
      expect(chain.eq).toHaveBeenCalledWith('role', 'student');
      expect(chain.order).toHaveBeenCalledWith('last_name');
      expect(result).toEqual(mockStudents);
    });
  });
});
