import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkOrder } from './entities/work-order.entity';
import { EFlowStage } from './entities/e-flow-stage.entity';
import { EndCustomer } from './entities/end-customer.entity';
import { Address } from './entities/address.entity';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { EndCustomersController } from './end-customers.controller';
import { WorkOrderTrackingController } from './tracking.controller';
import { User } from '../identity/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([WorkOrder, EFlowStage, EndCustomer, Address, User])],
  providers: [OrdersService],
  controllers: [WorkOrderTrackingController, OrdersController, EndCustomersController],
  exports: [OrdersService, TypeOrmModule],
})
export class OrdersModule {}
