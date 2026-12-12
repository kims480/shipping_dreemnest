import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from './guards/roles.decorator';
import { IdentityService } from './identity.service';
import { User, UserRole } from './entities/user.entity';

/** Never send password hashes to clients. */
function toPublic(user: User): Omit<User, 'passwordHash'> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...rest } = user;
  return rest;
}

interface RegisterDto {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  zoneId?: string;
}

interface LoginDto {
  email: string;
  password: string;
}

@ApiTags('identity')
@Controller('auth')
export class IdentityController {
  constructor(private readonly identityService: IdentityService) {}

  /** Only admins create accounts (the web Settings page). */
  @Post('register')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  register(@Body() dto: RegisterDto) {
    return this.identityService.register(dto).then(toPublic);
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.identityService.login(dto.email, dto.password);
  }

  /** Staff list users, e.g. to pick a driver for a work order. */
  @Get('users')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.DISPATCH, UserRole.DFP, UserRole.WAREHOUSE)
  findAllUsers(@Query('role') role?: string) {
    return this.identityService.findAll(role as UserRole | undefined).then((users) => users.map(toPublic));
  }

  @Patch('users/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  updateUser(
    @Param('id') id: string,
    @Body() body: { fullName?: string; role?: string; zoneId?: string | null; active?: boolean; password?: string },
  ) {
    return this.identityService.updateUser(id, body).then(toPublic);
  }

  @Delete('users/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  deleteUser(@Param('id') id: string, @Req() req: { user: { userId: string } }) {
    return this.identityService.deleteUser(id, req.user.userId);
  }
}
