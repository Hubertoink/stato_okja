import {
  BadRequestException,
  ForbiddenException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { DataSource, IsNull } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { OrgScopeGuard } from '../auth/org-scope.guard';
import { resolveOrgScope, type OrgScopedUser } from '../auth/org-scope-access';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AuditService } from '../common/audit.service';
import { ActivityType, AuditAction } from '../common/enums';
import { Project } from '../projects/entities/project.entity';
import { VisitorFeature, type VisitorFeatureKind } from './entities/visitor-feature.entity';
import { OrgsService } from '../orgs/orgs.service';

type Request = { user: OrgScopedUser & { id: string }; effectiveOrgId?: string | null };

function scope(req: Request) {
  return resolveOrgScope({ ...req.user, effectiveOrgId: req.effectiveOrgId });
}

class CreateFeatureDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsIn(['count', 'binary', 'distribution'])
  kind!: VisitorFeatureKind;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  options?: string[];

  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsEnum(ActivityType)
  activityType?: ActivityType;
}

class UpdateFeatureDto {
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

@Controller('taxonomy/visitor-features')
@UseGuards(JwtAuthGuard, OrgScopeGuard, RolesGuard)
export class VisitorFeaturesController {
  constructor(
    private readonly db: DataSource,
    private readonly audit: AuditService,
    private readonly orgs: OrgsService,
  ) {}

  @Get()
  async list(@Req() req: Request) {
    const orgId = scope(req);
    return this.orgs.listVisibleVisitorFeaturesForOrg(orgId);
  }

  @Post()
  @Roles('superadmin', 'org_admin', 'editor')
  async create(@Req() req: Request, @Body() input: CreateFeatureDto) {
    const orgId = scope(req);
    if (!(await this.orgs.canCreateOwnTaxonomy(orgId, 'visitorFeatures'))) {
      throw new ForbiddenException('Eigene Besuchermerkmale sind für diese Organisation gesperrt.');
    }
    const name = input.name.trim();
    const options =
      input.kind === 'count'
        ? ['Anzahl']
        : input.kind === 'binary'
          ? ['Ja', 'Nein']
          : (input.options ?? []).map((option) => option.trim());
    const labels = new Set(options.map((option) => option.toLowerCase()));
    if (
      !name ||
      (input.kind === 'distribution' && options.length < 2) ||
      labels.size !== options.length ||
      labels.has('') ||
      labels.has('keine angabe')
    ) {
      throw new BadRequestException(
        'Name und eindeutige Antworten angeben. „Keine Angabe“ wird automatisch berechnet.',
      );
    }
    if (input.projectId) {
      const project = await this.db
        .getRepository(Project)
        .findOneBy({ id: input.projectId, orgId: orgId ?? IsNull() });
      if (!project || (input.activityType && input.activityType !== project.type)) {
        throw new BadRequestException('Ungültige Projektauswahl für das Besuchermerkmal.');
      }
    }
    const definitions = await this.orgs.listVisibleVisitorFeaturesForOrg(orgId);
    if (definitions.some((item) => item.active && item.name.toLowerCase() === name.toLowerCase())) {
      throw new BadRequestException('Dieses Besuchermerkmal ist bereits aktiv.');
    }
    const feature = await this.db.getRepository(VisitorFeature).save({
      orgId,
      name,
      options,
      kind: input.kind,
      description: input.description?.trim() || '',
      projectId: input.projectId ?? null,
      activityType: input.activityType ?? null,
      active: true,
    });
    await this.audit.log({
      action: AuditAction.CREATE,
      entityType: 'visitor_feature',
      entityId: feature.id,
      entityTitle: name,
      orgId,
      user: req.user,
    });
    return feature;
  }

  @Patch(':id')
  @Roles('superadmin', 'org_admin', 'editor')
  async update(
    @Req() req: Request,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: UpdateFeatureDto,
  ) {
    const orgId = scope(req);
    if (!(await this.orgs.canCreateOwnTaxonomy(orgId, 'visitorFeatures'))) {
      throw new ForbiddenException('Eigene Besuchermerkmale sind für diese Organisation gesperrt.');
    }
    const repo = this.db.getRepository(VisitorFeature);
    const feature = await repo.findOneBy({ id, orgId: orgId ?? IsNull() });
    if (!feature) throw new NotFoundException();
    if (typeof input.active === 'boolean') feature.active = input.active;
    if (typeof input.description === 'string') feature.description = input.description.trim();
    await repo.save(feature);
    await this.audit.log({
      action: AuditAction.UPDATE,
      entityType: 'visitor_feature',
      entityId: id,
      entityTitle: feature.name,
      orgId,
      user: req.user,
    });
    return feature;
  }
}
