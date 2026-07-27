import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ProviderKind } from '@prisma/client';
import { IsEnum, IsObject, IsOptional, IsString, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ProvidersService } from './providers.service';

class CreateProviderDto {
  @IsEnum(ProviderKind)
  kind!: ProviderKind;

  @IsString()
  @MinLength(2)
  name!: string;

  @IsObject()
  secrets!: Record<string, string>;

  @IsOptional()
  @IsObject()
  meta?: Record<string, unknown>;
}

@ApiTags('providers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('environments/:environmentId/providers')
export class ProvidersController {
  constructor(private readonly providers: ProvidersService) {}

  @Get()
  list(@Param('environmentId') environmentId: string) {
    return this.providers.list(environmentId);
  }

  @Post()
  create(
    @Param('environmentId') environmentId: string,
    @Body() dto: CreateProviderDto,
    @Req() req: { user: { id: string } },
  ) {
    return this.providers.create({ environmentId, ...dto }, req.user.id);
  }
}
