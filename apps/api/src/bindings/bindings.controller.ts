import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BindingsService } from './bindings.service';

class CreateBindingDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsOptional()
  @IsString()
  domainId?: string;

  @IsOptional()
  @IsString()
  dnsRecordId?: string;

  @IsOptional()
  @IsString()
  proxyHostId?: string;

  @IsOptional()
  @IsString()
  containerId?: string;

  @IsOptional()
  @IsString()
  stackId?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

@ApiTags('bindings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('environments/:environmentId/bindings')
export class BindingsController {
  constructor(private readonly bindings: BindingsService) {}

  @Get()
  list(@Param('environmentId') environmentId: string) {
    return this.bindings.list(environmentId);
  }

  @Post()
  create(
    @Param('environmentId') environmentId: string,
    @Body() dto: CreateBindingDto,
    @Req() req: { user: { id: string } },
  ) {
    return this.bindings.create({ environmentId, ...dto }, req.user.id);
  }
}
