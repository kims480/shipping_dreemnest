import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { AccountingController } from './modules/accounting/accounting.controller';
import { AccountingService } from './modules/accounting/accounting.service';
import { AnalyticsController } from './modules/analytics/analytics.controller';
import { AnalyticsService } from './modules/analytics/analytics.service';
import { FulfillmentController } from './modules/fulfillment/fulfillment.controller';
import { FulfillmentService } from './modules/fulfillment/fulfillment.service';
import { JwtStrategy } from './modules/identity/strategies/jwt.strategy';
import { SystemConfig } from './modules/integrations/entities/system-config.entity';
import { SystemConfigController } from './modules/integrations/system-config.controller';
import { NotificationsController } from './modules/notifications/notifications.controller';
import { NotificationsService } from './modules/notifications/notifications.service';
import { Address } from './modules/orders/entities/address.entity';
import { EndCustomer } from './modules/orders/entities/end-customer.entity';
import { EndCustomersController } from './modules/orders/end-customers.controller';
import { ProblemManagementController } from './modules/problem-management/problem-management.controller';
import { ProblemManagementService } from './modules/problem-management/problem-management.service';
import { ZonesController } from './modules/zones/zones.controller';
import { ZonesService } from './modules/zones/zones.service';

/** Any method returns an empty list, so a request that passes the guards succeeds. */
const stub = new Proxy({}, { get: (_t, prop) => (prop === 'then' ? undefined : () => []) });

type Method = 'get' | 'post' | 'patch' | 'put';

/** method, path, a role that may call it, a role that may not */
const PROTECTED: [Method, string, string, string][] = [
  ['get', '/zones', 'dfp', 'merchant'],
  ['get', '/zones/dfps', 'warehouse', 'driver'],
  ['post', '/zones/dfps', 'admin', 'dispatch'],
  ['patch', '/zones/dfps/1', 'admin', 'dfp'],
  ['post', '/zones/dfps/1/location', 'dfp', 'merchant'],
  ['patch', '/zones/1', 'admin', 'dfp'],
  ['get', '/analytics/dashboard', 'dispatch', 'merchant'],
  ['get', '/payments', 'dispatch', 'driver'],
  ['post', '/payments', 'admin', 'merchant'],
  ['patch', '/payments/1/reconcile', 'dispatch', 'dfp'],
  ['get', '/notifications/templates', 'admin', 'dispatch'],
  ['patch', '/notifications/templates/1', 'admin', 'merchant'],
  ['post', '/notifications/dispatch', 'dispatch', 'merchant'],
  ['get', '/system-config', 'admin', 'dispatch'],
  ['put', '/system-config/key', 'admin', 'dispatch'],
  ['get', '/problems', 'dfp', 'merchant'],
  ['patch', '/problems/1/assign', 'dispatch', 'driver'],
  ['patch', '/problems/1/resolve', 'admin', 'merchant'],
  ['post', '/fulfillment/delivery-confirmations', 'dfp', 'merchant'],
  ['get', '/end-customers', 'dispatch', 'merchant'],
];

describe('API access control', () => {
  let app: INestApplication;
  let token: (role: string) => string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ ignoreEnvFile: true, load: [() => ({ JWT_SECRET: 'test-secret' })] }),
        PassportModule,
        JwtModule.register({ secret: 'test-secret' }),
      ],
      controllers: [
        AccountingController,
        AnalyticsController,
        EndCustomersController,
        FulfillmentController,
        NotificationsController,
        ProblemManagementController,
        SystemConfigController,
        ZonesController,
      ],
      providers: [
        JwtStrategy,
        ...[AccountingService, AnalyticsService, FulfillmentService, NotificationsService, ProblemManagementService, ZonesService].map(
          (provide) => ({ provide, useValue: stub }),
        ),
        ...[Address, EndCustomer, SystemConfig].map((e) => ({ provide: getRepositoryToken(e), useValue: stub })),
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    const jwt = moduleRef.get(JwtService);
    token = (role) => jwt.sign({ sub: 'u1', email: 'u@example.com', role });
  });

  afterAll(() => app.close());

  it.each(PROTECTED)('%s %s needs a login and the right role', async (method, path, allowed, denied) => {
    const call = () => request(app.getHttpServer())[method](path).send({});
    await call().expect(401);
    await call().set('Authorization', `Bearer ${token(denied)}`).expect(403);
    const res = await call().set('Authorization', `Bearer ${token(allowed)}`);
    expect(res.status).toBeLessThan(300);
  });

  it('keeps ratings and customer complaints open to the public tracking page', async () => {
    const http = request(app.getHttpServer());
    await http.post('/fulfillment/ratings').send({ score: 5 }).expect(201);
    await http.post('/problems').send({ source: 'end_customer_complaint' }).expect(201);
  });

  it('lets only signed-in users raise other kinds of problem', async () => {
    const http = request(app.getHttpServer());
    await http.post('/problems').send({ source: 'dfp_reported' }).expect(401);
    await http.post('/problems').set('Authorization', `Bearer ${token('dfp')}`).send({ source: 'dfp_reported' }).expect(201);
  });
});
