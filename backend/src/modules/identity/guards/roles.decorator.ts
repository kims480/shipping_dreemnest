import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../entities/user.entity';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

/** Roles that run operations: everyone who signs in except merchants and drivers. */
export const STAFF_ROLES = [UserRole.ADMIN, UserRole.DISPATCH, UserRole.DFP, UserRole.WAREHOUSE];
