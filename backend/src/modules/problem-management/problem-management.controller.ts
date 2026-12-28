import { Body, Controller, Get, Param, Patch, Post, Query, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../identity/guards/optional-jwt-auth.guard';
import { RolesGuard } from '../identity/guards/roles.guard';
import { Roles, STAFF_ROLES } from '../identity/guards/roles.decorator';
import { UserRole } from '../identity/entities/user.entity';
import { ProblemManagementService } from './problem-management.service';
import { ProblemSource, ProblemStatus } from './entities/problem-record.entity';

interface RaiseProblemDto {
  workOrderId: string;
  source: ProblemSource;
  category: string;
  description: string;
}

@ApiTags('problem-management')
@Controller('problems')
export class ProblemManagementController {
  constructor(private readonly problemService: ProblemManagementService) {}

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...STAFF_ROLES)
  findAll(@Query('status') status?: ProblemStatus) {
    return this.problemService.findAll(status);
  }

  /** Public for end-customer complaints from the tracking page. Every other source needs a signed-in user. */
  @Post()
  @ApiBearerAuth()
  @UseGuards(OptionalJwtAuthGuard)
  raise(@Req() req: { user?: { role: UserRole } }, @Body() dto: RaiseProblemDto) {
    if (!req.user && dto.source !== ProblemSource.END_CUSTOMER_COMPLAINT) throw new UnauthorizedException();
    return this.problemService.raise(dto);
  }

  @Patch(':id/assign')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...STAFF_ROLES)
  assign(@Param('id') id: string, @Body('userId') userId: string) {
    return this.problemService.assign(id, userId);
  }

  @Patch(':id/resolve')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...STAFF_ROLES)
  resolve(@Param('id') id: string, @Body('resolutionNotes') resolutionNotes: string) {
    return this.problemService.resolve(id, resolutionNotes);
  }
}
