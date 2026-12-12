import { ExecutionContext, INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { OrgScopeGuard } from '../auth/org-scope.guard';
import { CustomKpisController } from './custom-kpis.controller';
import { CustomKpisService } from './custom-kpis.service';

describe('custom KPI results query', () => {
  let app: INestApplication;
  let url: string;
  const getResults = jest.fn().mockResolvedValue([]);

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [CustomKpisController],
      providers: [{ provide: CustomKpisService, useValue: { getResults } }],
    })
      .overrideGuard(JwtAuthGuard).useValue({
        canActivate(context: ExecutionContext) {
          context.switchToHttp().getRequest().user = { id: 'editor', orgId: 'home', role: 'editor' };
          return true;
        },
      })
      .overrideGuard(OrgScopeGuard).useValue({ canActivate: () => true })
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true, forbidNonWhitelisted: true, transform: true,
      transformOptions: { enableImplicitConversion: true },
    }));
    await app.listen(0, '127.0.0.1');
    url = (await app.getUrl()) + '/stats/custom-kpis/results?surface=statistics';
  });

  afterAll(() => app.close());

  it.each(['from', 'to'])('rejects repeated %s values before calculating results', async key => {
    const response = await fetch(url + '&' + key + '=2026-01-01&' + key + '=2026-01-02');
    expect(response.status).toBe(400);
    expect(getResults).not.toHaveBeenCalled();
  });

  it('accepts a calendar date and an ISO timestamp', async () => {
    const response = await fetch(url + '&from=2026-01-01&to=2026-02-01T00:00:00Z');
    expect(response.status).toBe(200);
    expect(getResults).toHaveBeenCalledWith('editor', expect.anything(), {
      surface: 'statistics', from: '2026-01-01', to: '2026-02-01T00:00:00Z',
    });
  });
});
