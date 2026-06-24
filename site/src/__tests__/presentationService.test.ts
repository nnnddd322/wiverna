import { describe, it, expect, vi, beforeEach } from 'vitest';
import { presentationService } from '../services/presentationService';
import { supabase } from '../lib/supabase';

function mockSupabaseChain(resolvedValue: { data?: any; error?: any }) {
  const chain: Record<string, any> = {};
  const methods = [
    'select', 'insert', 'update', 'upsert', 'delete',
    'eq', 'single', 'maybeSingle',
  ];
  methods.forEach((m) => {
    chain[m] = vi.fn().mockReturnValue(chain);
  });
  chain.single = vi.fn().mockResolvedValue(resolvedValue);
  chain.maybeSingle = vi.fn().mockResolvedValue(resolvedValue);
  return chain;
}

describe('presentationService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getPresentationByLectureId', () => {
    it('returns presentation when found', async () => {
      const mockPres = { id: 'p1', lecture_id: 'l1', file_path: 'l1/source.pptx', status: 'ready' };
      const chain = mockSupabaseChain({ data: mockPres, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await presentationService.getPresentationByLectureId('l1');
      expect(supabase.from).toHaveBeenCalledWith('presentations');
      expect(chain.eq).toHaveBeenCalledWith('lecture_id', 'l1');
      expect(result).toEqual(mockPres);
    });

    it('returns null when not found', async () => {
      const chain = mockSupabaseChain({ data: null, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await presentationService.getPresentationByLectureId('l1');
      expect(result).toBeNull();
    });

    it('throws on error', async () => {
      const chain = mockSupabaseChain({ data: null, error: new Error('DB error') });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await expect(presentationService.getPresentationByLectureId('l1')).rejects.toThrow('DB error');
    });
  });

  describe('uploadPresentationFile', () => {
    it('uploads file to correct path', async () => {
      const mockFile = new File(['content'], 'test.pptx', { type: 'application/vnd.ms-powerpoint' });
      const mockStorageBucket = {
        remove: vi.fn().mockResolvedValue({ error: null }),
        upload: vi.fn().mockResolvedValue({ error: null }),
        list: vi.fn(),
        getPublicUrl: vi.fn(),
      };
      vi.mocked(supabase.storage.from).mockReturnValue(mockStorageBucket as any);

      const result = await presentationService.uploadPresentationFile(mockFile, 'l1');
      expect(result).toBe('l1/source.pptx');
      expect(mockStorageBucket.remove).toHaveBeenCalledWith(['l1/source.pptx']);
      expect(mockStorageBucket.upload).toHaveBeenCalledWith('l1/source.pptx', mockFile, {
        cacheControl: '3600',
        upsert: true,
      });
    });

    it('throws on upload error', async () => {
      const mockFile = new File(['content'], 'test.pptx');
      const mockStorageBucket = {
        remove: vi.fn().mockResolvedValue({ error: null }),
        upload: vi.fn().mockResolvedValue({ error: new Error('Upload failed') }),
        list: vi.fn(),
        getPublicUrl: vi.fn(),
      };
      vi.mocked(supabase.storage.from).mockReturnValue(mockStorageBucket as any);

      await expect(
        presentationService.uploadPresentationFile(mockFile, 'l1')
      ).rejects.toThrow('Upload failed');
    });
  });

  describe('upsertPresentation', () => {
    it('upserts with processing status', async () => {
      const mockPres = { id: 'p1', lecture_id: 'l1', status: 'processing' };
      const chain = mockSupabaseChain({ data: mockPres, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await presentationService.upsertPresentation('l1', 'l1/source.pptx');
      expect(chain.upsert).toHaveBeenCalledWith(
        {
          lecture_id: 'l1',
          file_path: 'l1/source.pptx',
          status: 'processing',
          error_message: null,
          slides_data: null,
        },
        { onConflict: 'lecture_id' }
      );
      expect(result).toEqual(mockPres);
    });
  });

  describe('updatePresentationStatus', () => {
    it('updates status to ready with slides data', async () => {
      const slidesData = { slides: [{ path: 'l1/slides/000.png' }] };
      const mockPres = { id: 'p1', status: 'ready', slides_data: slidesData };
      const chain = mockSupabaseChain({ data: mockPres, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await presentationService.updatePresentationStatus('p1', 'ready', slidesData);
      expect(chain.update).toHaveBeenCalledWith({
        status: 'ready',
        slides_data: slidesData,
      });
      expect(result).toEqual(mockPres);
    });

    it('updates status to error with message', async () => {
      const mockPres = { id: 'p1', status: 'error', error_message: 'Something broke' };
      const chain = mockSupabaseChain({ data: mockPres, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      const result = await presentationService.updatePresentationStatus(
        'p1', 'error', undefined, 'Something broke'
      );
      expect(chain.update).toHaveBeenCalledWith({
        status: 'error',
        error_message: 'Something broke',
      });
      expect(result).toEqual(mockPres);
    });

    it('updates status only when no optional params', async () => {
      const chain = mockSupabaseChain({ data: { id: 'p1', status: 'processing' }, error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await presentationService.updatePresentationStatus('p1', 'processing');
      expect(chain.update).toHaveBeenCalledWith({ status: 'processing' });
    });
  });

  describe('getPresentationUrl', () => {
    it('returns public URL for file path', () => {
      const mockStorageBucket = {
        getPublicUrl: vi.fn().mockReturnValue({
          data: { publicUrl: 'https://storage.example.com/presentations/l1/source.pptx' },
        }),
      };
      vi.mocked(supabase.storage.from).mockReturnValue(mockStorageBucket as any);

      const result = presentationService.getPresentationUrl('l1/source.pptx');
      expect(supabase.storage.from).toHaveBeenCalledWith('presentations');
      expect(mockStorageBucket.getPublicUrl).toHaveBeenCalledWith('l1/source.pptx');
      expect(result).toBe('https://storage.example.com/presentations/l1/source.pptx');
    });
  });

  describe('getSlideUrl', () => {
    it('generates correct padded slide path', () => {
      const spy = vi.spyOn(presentationService, 'getPresentationUrl').mockReturnValue('https://example.com/url');

      presentationService.getSlideUrl('l1', 0);
      expect(spy).toHaveBeenCalledWith('l1/slides/000.png');

      presentationService.getSlideUrl('l1', 5);
      expect(spy).toHaveBeenCalledWith('l1/slides/005.png');

      presentationService.getSlideUrl('l1', 42);
      expect(spy).toHaveBeenCalledWith('l1/slides/042.png');

      presentationService.getSlideUrl('l1', 100);
      expect(spy).toHaveBeenCalledWith('l1/slides/100.png');

      spy.mockRestore();
    });
  });

  describe('getThumbUrl', () => {
    it('generates correct thumb path', () => {
      const spy = vi.spyOn(presentationService, 'getPresentationUrl').mockReturnValue('https://example.com/url');

      presentationService.getThumbUrl('l1');
      expect(spy).toHaveBeenCalledWith('l1/thumb.png');

      spy.mockRestore();
    });
  });

  describe('deleteOldSlides', () => {
    it('deletes all files in slides directory', async () => {
      const mockFiles = [
        { name: '000.png' },
        { name: '001.png' },
        { name: '002.png' },
      ];
      const mockStorageBucket = {
        list: vi.fn().mockResolvedValue({ data: mockFiles }),
        remove: vi.fn().mockResolvedValue({ error: null }),
      };
      vi.mocked(supabase.storage.from).mockReturnValue(mockStorageBucket as any);

      await presentationService.deleteOldSlides('l1');
      expect(mockStorageBucket.list).toHaveBeenCalledWith('l1/slides');
      expect(mockStorageBucket.remove).toHaveBeenCalledWith([
        'l1/slides/000.png',
        'l1/slides/001.png',
        'l1/slides/002.png',
      ]);
    });

    it('skips removal when no files exist', async () => {
      const mockStorageBucket = {
        list: vi.fn().mockResolvedValue({ data: [] }),
        remove: vi.fn(),
      };
      vi.mocked(supabase.storage.from).mockReturnValue(mockStorageBucket as any);

      await presentationService.deleteOldSlides('l1');
      expect(mockStorageBucket.remove).not.toHaveBeenCalled();
    });
  });

  describe('uploadAndCreatePresentation', () => {
    it('throws when presentation is already processing', async () => {
      vi.spyOn(presentationService, 'getPresentationByLectureId').mockResolvedValue({
        id: 'p1', status: 'processing',
      } as any);

      const mockFile = new File(['content'], 'test.pptx');
      await expect(
        presentationService.uploadAndCreatePresentation(mockFile, 'l1')
      ).rejects.toThrow('Презентация уже обрабатывается');
    });
  });

  describe('deletePresentation', () => {
    it('skips deletion when no presentation exists', async () => {
      vi.spyOn(presentationService, 'getPresentationByLectureId').mockResolvedValue(null);

      await presentationService.deletePresentation('l1');
      // Should return early without calling storage or DB delete
      expect(supabase.storage.from).not.toHaveBeenCalled();
    });

    it('deletes files and DB record', async () => {
      const mockPres = {
        id: 'p1',
        lecture_id: 'l1',
        file_path: 'l1/source.pptx',
        slides_data: {
          slides: [
            { path: 'l1/slides/000.png', thumbPath: 'l1/thumb_000.png' },
            { path: 'l1/slides/001.png' },
          ],
        },
      };
      vi.spyOn(presentationService, 'getPresentationByLectureId').mockResolvedValue(mockPres as any);

      const mockStorageBucket = {
        remove: vi.fn().mockResolvedValue({ error: null }),
      };
      vi.mocked(supabase.storage.from).mockReturnValue(mockStorageBucket as any);

      const chain: Record<string, any> = {};
      chain.delete = vi.fn().mockReturnValue(chain);
      chain.eq = vi.fn().mockResolvedValue({ error: null });
      vi.mocked(supabase.from).mockReturnValue(chain as any);

      await presentationService.deletePresentation('l1');

      expect(mockStorageBucket.remove).toHaveBeenCalledWith([
        'l1/source.pptx',
        'l1/slides/000.png',
        'l1/thumb_000.png',
        'l1/slides/001.png',
      ]);
      expect(chain.delete).toHaveBeenCalled();
    });
  });
});
