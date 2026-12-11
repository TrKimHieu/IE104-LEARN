import { describe, expect, it } from 'vitest';
import { AiService } from '../ai.service';

describe('AiService.listJobs', () => {
  it('trả về đủ thông tin job, không phải object rỗng', async () => {
    const jobs = {
      listOwned: async () => [
        {
          id: 'j1',
          courseId: 'c1',
          documentId: null,
          type: 'LESSON_GENERATE',
          status: 'RUNNING',
          progress: 40,
          progressLabel: null,
          error: null,
          queuedAt: new Date('2026-12-01T00:00:00Z'),
          startedAt: null,
          finishedAt: null,
        },
      ],
    };
    const none = undefined as never;
    const service = new AiService(none, none, none, none, jobs as never, none);

    const res = await service.listJobs('u1');

    expect(JSON.parse(JSON.stringify(res)).jobs[0]).toMatchObject({ id: 'j1', status: 'RUNNING' });
  });
});
