import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';

export type SyncJobName = 'ovh.domains' | 'npm.proxy-hosts' | 'docker.containers';

@Processor('sync')
export class SyncProcessor extends WorkerHost {
  private readonly logger = new Logger(SyncProcessor.name);

  async process(job: Job<{ environmentId: string }>): Promise<{ ok: boolean }> {
    this.logger.log(`Processing sync job ${job.name} env=${job.data.environmentId}`);
    // V1 stubs — real provider reconciliation wired in week 2
    switch (job.name as SyncJobName) {
      case 'ovh.domains':
      case 'npm.proxy-hosts':
      case 'docker.containers':
        await new Promise((r) => setTimeout(r, 50));
        break;
      default:
        this.logger.warn(`Unknown job ${job.name}`);
    }
    return { ok: true };
  }
}
