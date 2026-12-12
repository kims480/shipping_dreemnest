import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkOrder, WorkOrderType, WorkOrderStatus } from './entities/work-order.entity';
import { EFlowStage, EFlowStageName } from './entities/e-flow-stage.entity';
import { EndCustomer } from './entities/end-customer.entity';
import { Address } from './entities/address.entity';
import { User, UserRole } from '../identity/entities/user.entity';

const NEW_FLOW: EFlowStageName[] = [
  EFlowStageName.WO_CREATED,
  EFlowStageName.PICKUP_FROM_STORE,
  EFlowStageName.WAREHOUSE_INBOUND,
  EFlowStageName.WAREHOUSE_OUTBOUND,
  EFlowStageName.OUT_FOR_DELIVERY,
];

const RETURN_FLOW: EFlowStageName[] = [
  EFlowStageName.WO_CREATED,
  EFlowStageName.PICKUP_FROM_CUSTOMER,
  EFlowStageName.WAREHOUSE_INBOUND,
  EFlowStageName.WAREHOUSE_OUTBOUND,
  EFlowStageName.OUT_FOR_DELIVERY_TO_STORE,
];

export interface InlineCustomerInput {
  fullName: string;
  phone: string;
  email?: string;
  address: {
    label: string;
    addressLine: string;
    city: string;
    lat?: number;
    lng?: number;
  };
}

export interface CreateWorkOrderInput {
  /** Auto-generated as DN-XXXXXX if omitted */
  reference?: string;
  type: WorkOrderType;
  merchantName: string;
  slaHours?: number;
  /** Option A: provide pre-existing IDs */
  endCustomerId?: string;
  deliveryAddressId?: string;
  /** Option B: create customer + address inline (find-or-create by phone) */
  customer?: InlineCustomerInput;
}

export interface UpdateWorkOrderInput {
  merchantName?: string;
  slaHours?: number;
  customer?: { fullName?: string; phone?: string; email?: string | null };
  address?: { addressLine?: string; city?: string; label?: string };
}

export interface WorkOrderFilters {
  reference?: string;
  type?: WorkOrderType;
  status?: WorkOrderStatus;
  assignedDfpId?: string;
  assignedDriverId?: string;
  merchantName?: string;
}

function generateReference(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `DN-${num}`;
}

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(WorkOrder) private readonly workOrderRepo: Repository<WorkOrder>,
    @InjectRepository(EFlowStage) private readonly stageRepo: Repository<EFlowStage>,
    @InjectRepository(EndCustomer) private readonly customerRepo: Repository<EndCustomer>,
    @InjectRepository(Address) private readonly addressRepo: Repository<Address>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  findAll(filters: WorkOrderFilters = {}): Promise<WorkOrder[]> {
    const qb = this.workOrderRepo
      .createQueryBuilder('wo')
      .leftJoinAndSelect('wo.stages', 'stages')
      .leftJoinAndSelect('wo.endCustomer', 'endCustomer')
      .leftJoinAndSelect('wo.deliveryAddress', 'deliveryAddress')
      .orderBy('wo.createdAt', 'DESC');

    if (filters.reference) {
      qb.andWhere('LOWER(wo.reference) LIKE :ref', { ref: `%${filters.reference.toLowerCase()}%` });
    }
    if (filters.type) qb.andWhere('wo.type = :type', { type: filters.type });
    if (filters.status) qb.andWhere('wo.status = :status', { status: filters.status });
    if (filters.assignedDfpId) qb.andWhere('wo.assignedDfpId = :dfpId', { dfpId: filters.assignedDfpId });
    if (filters.assignedDriverId) qb.andWhere('wo.assignedDriverId = :driverId', { driverId: filters.assignedDriverId });
    if (filters.merchantName) {
      qb.andWhere('LOWER(wo.merchantName) LIKE :merchant', { merchant: `%${filters.merchantName.toLowerCase()}%` });
    }

    return qb.getMany();
  }

  async findOne(id: string): Promise<WorkOrder> {
    const workOrder = await this.workOrderRepo.findOne({
      where: { id },
      relations: { stages: true, endCustomer: true, deliveryAddress: true },
    });
    if (!workOrder) throw new NotFoundException(`Work order ${id} not found`);
    return workOrder;
  }

  async findByReference(reference: string): Promise<WorkOrder | null> {
    return this.workOrderRepo.findOne({
      where: { reference },
      relations: { stages: true, endCustomer: true, deliveryAddress: true },
    });
  }

  async create(input: CreateWorkOrderInput): Promise<WorkOrder> {
    let endCustomerId = input.endCustomerId;
    let deliveryAddressId = input.deliveryAddressId;

    // Find-or-create customer + address when provided inline
    if (input.customer) {
      const { customer } = input;
      let existing = await this.customerRepo.findOne({ where: { phone: customer.phone } });
      if (!existing) {
        existing = await this.customerRepo.save(
          this.customerRepo.create({
            fullName: customer.fullName,
            phone: customer.phone,
            email: customer.email ?? null,
          }),
        );
      }
      endCustomerId = existing.id;

      const addr = await this.addressRepo.save(
        this.addressRepo.create({
          endCustomerId: existing.id,
          label: customer.address.label,
          addressLine: customer.address.addressLine,
          city: customer.address.city,
          lat: customer.address.lat ?? null,
          lng: customer.address.lng ?? null,
          isDefault: true,
        }),
      );
      deliveryAddressId = addr.id;
    }

    if (!endCustomerId || !deliveryAddressId) {
      throw new Error('Must provide either customer object or endCustomerId + deliveryAddressId');
    }

    const slaHours = input.slaHours ?? 48;
    const now = new Date();
    const slaDeadline = new Date(now.getTime() + slaHours * 60 * 60 * 1000);
    const flow = input.type === WorkOrderType.NEW ? NEW_FLOW : RETURN_FLOW;
    const reference = input.reference ?? generateReference();

    const workOrder = this.workOrderRepo.create({
      reference,
      type: input.type,
      merchantName: input.merchantName,
      endCustomerId,
      deliveryAddressId,
      slaHours,
      slaDeadline,
      currentStage: flow[0],
      stages: flow.map((name, index) =>
        this.stageRepo.create({ name, enteredAt: index === 0 ? now : null, completedAt: null }),
      ),
    });

    return this.workOrderRepo.save(workOrder);
  }

  /** Edit order details. The SLA deadline moves with the SLA hours, counted from creation. */
  async update(id: string, input: UpdateWorkOrderInput): Promise<WorkOrder> {
    const wo = await this.findOne(id);
    if (input.merchantName !== undefined && input.merchantName.trim()) wo.merchantName = input.merchantName.trim();
    if (input.slaHours !== undefined && Number(input.slaHours) > 0) {
      wo.slaHours = Math.round(Number(input.slaHours));
      wo.slaDeadline = new Date(new Date(wo.createdAt).getTime() + wo.slaHours * 3600 * 1000);
      wo.slaBreached = wo.slaDeadline.getTime() < Date.now() && wo.status !== WorkOrderStatus.DELIVERED;
    }
    if (input.customer && wo.endCustomer) {
      const c = wo.endCustomer;
      if (input.customer.fullName?.trim()) c.fullName = input.customer.fullName.trim();
      if (input.customer.phone?.trim()) c.phone = input.customer.phone.trim();
      if (input.customer.email !== undefined) c.email = input.customer.email || null;
      await this.customerRepo.save(c);
    }
    if (input.address && wo.deliveryAddress) {
      const a = wo.deliveryAddress;
      if (input.address.addressLine !== undefined) a.addressLine = input.address.addressLine;
      if (input.address.city?.trim()) a.city = input.address.city.trim();
      if (input.address.label?.trim()) a.label = input.address.label.trim();
      await this.addressRepo.save(a);
    }
    await this.workOrderRepo.save(wo);
    return this.findOne(id);
  }

  /** Cancel an order that is still open. */
  async cancel(id: string): Promise<WorkOrder> {
    const wo = await this.findOne(id);
    if (wo.status === WorkOrderStatus.DELIVERED) throw new ConflictException('A delivered work order cannot be cancelled');
    wo.status = WorkOrderStatus.CANCELLED;
    await this.workOrderRepo.save(wo);
    return this.findOne(id);
  }

  /** Permanently remove an order and its stages. Refused once payments, ratings or confirmations exist. */
  async remove(id: string): Promise<{ id: string; deleted: true }> {
    const wo = await this.findOne(id);
    const rows: Array<{ n: string }> = await this.workOrderRepo.query(
      `SELECT (SELECT COUNT(*) FROM payments WHERE work_order_id = $1)
            + (SELECT COUNT(*) FROM ratings WHERE work_order_id = $1)
            + (SELECT COUNT(*) FROM delivery_confirmations WHERE work_order_id = $1)
            + (SELECT COUNT(*) FROM problem_records WHERE work_order_id = $1) AS n`,
      [wo.id],
    );
    if (Number(rows[0]?.n ?? 0) > 0) {
      throw new ConflictException('This work order has payments, ratings, confirmations or problems linked to it. Cancel it instead.');
    }
    await this.workOrderRepo.manager.transaction(async (m) => {
      await m.delete(EFlowStage, { workOrderId: wo.id });
      await m.delete(WorkOrder, { id: wo.id });
    });
    return { id, deleted: true };
  }

  async advanceStage(id: string): Promise<WorkOrder> {
    const workOrder = await this.findOne(id);
    const orderedStages = workOrder.stages.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const currentIndex = orderedStages.findIndex((s) => s.name === workOrder.currentStage);
    const current = orderedStages[currentIndex];
    const next = orderedStages[currentIndex + 1];

    const now = new Date();
    if (current && !current.completedAt) {
      current.completedAt = now;
      await this.stageRepo.save(current);
    }

    if (next) {
      next.enteredAt = now;
      await this.stageRepo.save(next);
      workOrder.currentStage = next.name;
    } else {
      workOrder.currentStage = EFlowStageName.DELIVERED;
      workOrder.status = workOrder.status === 'problem' ? workOrder.status : ('delivered' as WorkOrder['status']);
    }

    return this.workOrderRepo.save(workOrder);
  }

  /** Assign (or with null, unassign) the driver for a work order. The user must be an active driver. */
  async assignDriver(id: string, driverId: string | null): Promise<WorkOrder> {
    const workOrder = await this.findOne(id);
    if (driverId) {
      const driver = await this.userRepo.findOne({ where: { id: driverId } });
      if (!driver || driver.role !== UserRole.DRIVER) throw new BadRequestException('User is not a driver');
      if (driver.active === false) throw new BadRequestException('Driver account is inactive');
    }
    workOrder.assignedDriverId = driverId;
    await this.workOrderRepo.update(id, { assignedDriverId: driverId });
    return workOrder;
  }

  /**
   * Public tracking lookup by exact reference. Returns only what the tracking
   * page needs, with the recipient's name, phone and street masked.
   */
  async trackByReference(reference: string) {
    const wo = await this.findByReference(reference.trim().toUpperCase());
    if (!wo) throw new NotFoundException(`Work order ${reference} not found`);
    const firstName = (wo.endCustomer?.fullName ?? '').split(/\s+/)[0] ?? '';
    const phone = wo.endCustomer?.phone ?? '';
    return {
      id: wo.id,
      reference: wo.reference,
      type: wo.type,
      status: wo.status,
      merchantName: wo.merchantName,
      currentStage: wo.currentStage,
      slaDeadline: wo.slaDeadline,
      slaBreached: wo.slaBreached,
      stages: wo.stages,
      endCustomer: { fullName: firstName, phone: phone.length > 4 ? `••••${phone.slice(-4)}` : '' },
      deliveryAddress: { addressLine: '', city: wo.deliveryAddress?.city ?? '' },
      createdAt: wo.createdAt,
      updatedAt: wo.updatedAt,
    };
  }
}
