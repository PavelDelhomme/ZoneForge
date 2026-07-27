import { Module } from '@nestjs/common';
import { StacksService } from './stacks.service';
import { StacksController } from './stacks.controller';

@Module({
  providers: [StacksService],
  controllers: [StacksController],
  exports: [StacksService],
})
export class StacksModule {}
