import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

@Injectable()
export class HealthService implements OnModuleInit {
  private readonly logger = new Logger(HealthService.name);

  onModuleInit() {
    this.logger.log('Worker health ok');
  }
}
