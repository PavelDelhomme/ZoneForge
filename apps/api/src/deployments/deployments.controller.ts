import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DeploymentsService } from './deployments.service';

class PublishDto {
  @IsOptional()
  @IsString()
  bindingId?: string;

  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  domainName!: string;

  @IsOptional()
  @IsString()
  subdomain?: string;

  @IsString()
  targetHost!: string;

  @IsInt()
  @Min(1)
  targetPort!: number;

  @IsOptional()
  @IsString()
  containerId?: string;

  @IsOptional()
  @IsString()
  stackId?: string;

  @IsOptional()
  @IsBoolean()
  sslEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  dryRun?: boolean;
}

@ApiTags('deployments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('environments/:environmentId/deployments')
export class DeploymentsController {
  constructor(private readonly deployments: DeploymentsService) {}

  @Get()
  list(@Param('environmentId') environmentId: string) {
    return this.deployments.list(environmentId);
  }

  @Post('publish')
  publish(
    @Param('environmentId') environmentId: string,
    @Body() dto: PublishDto,
    @Req() req: { user: { id: string } },
  ) {
    return this.deployments.publish({ ...dto, environmentId }, req.user.id);
  }
}
