import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OrdersService } from './orders.service';

/**
 * Public, unauthenticated tracking for end customers (web /track page).
 * Kept apart from OrdersController, which requires a signed-in user.
 */
@ApiTags('orders')
@Controller('work-orders/track')
export class WorkOrderTrackingController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get(':reference')
  track(@Param('reference') reference: string) {
    return this.ordersService.trackByReference(reference);
  }
}
