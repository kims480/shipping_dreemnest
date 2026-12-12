import { Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import type { CreateWorkOrderInput, UpdateWorkOrderInput, WorkOrderFilters } from './orders.service';
import { WorkOrder, WorkOrderType, WorkOrderStatus } from './entities/work-order.entity';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { RolesGuard } from '../identity/guards/roles.guard';
import { Roles } from '../identity/guards/roles.decorator';
import { UserRole } from '../identity/entities/user.entity';

interface AuthedRequest {
  user: { userId: string; email: string; role: UserRole };
}

/** Roles that run operations and may see and manage every work order. */
const STAFF = [UserRole.ADMIN, UserRole.DISPATCH, UserRole.DFP, UserRole.WAREHOUSE];

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('work-orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  /** Drivers only get the work orders assigned to them. */
  @Get()
  findAll(
    @Req() req: AuthedRequest,
    @Query('reference') reference?: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('assignedDfpId') assignedDfpId?: string,
    @Query('assignedDriverId') assignedDriverId?: string,
    @Query('merchantName') merchantName?: string,
  ) {
    const filters: WorkOrderFilters = {
      reference,
      type: type as WorkOrderType | undefined,
      status: status as WorkOrderStatus | undefined,
      assignedDfpId,
      assignedDriverId: req.user.role === UserRole.DRIVER ? req.user.userId : assignedDriverId,
      merchantName,
    };
    return this.ordersService.findAll(filters);
  }

  @Get(':id')
  async findOne(@Req() req: AuthedRequest, @Param('id') id: string) {
    const wo = await this.ordersService.findOne(id);
    this.assertDriverOwns(req, wo);
    return wo;
  }

  @Post()
  @Roles(...STAFF, UserRole.MERCHANT)
  create(@Body() dto: CreateWorkOrderInput) {
    return this.ordersService.create(dto);
  }

  @Patch(':id/advance')
  @Roles(...STAFF, UserRole.DRIVER)
  async advance(@Req() req: AuthedRequest, @Param('id') id: string) {
    if (req.user.role === UserRole.DRIVER) {
      this.assertDriverOwns(req, await this.ordersService.findOne(id));
    }
    return this.ordersService.advanceStage(id);
  }

  @Patch(':id/assign-driver')
  @Roles(...STAFF)
  assignDriver(@Param('id') id: string, @Body() body: { driverId: string | null }) {
    return this.ordersService.assignDriver(id, body?.driverId || null);
  }

  @Patch(':id')
  @Roles(...STAFF)
  update(@Param('id') id: string, @Body() body: UpdateWorkOrderInput) {
    return this.ordersService.update(id, body ?? {});
  }

  @Patch(':id/cancel')
  @Roles(...STAFF)
  cancel(@Param('id') id: string) {
    return this.ordersService.cancel(id);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id') id: string) {
    return this.ordersService.remove(id);
  }

  private assertDriverOwns(req: AuthedRequest, wo: WorkOrder): void {
    if (req.user.role === UserRole.DRIVER && wo.assignedDriverId !== req.user.userId) {
      throw new NotFoundException(`Work order ${wo.id} not found`);
    }
  }
}
