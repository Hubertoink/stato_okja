import { VisitorFeature } from '../taxonomy/entities/visitor-feature.entity';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organization } from './entities/organization.entity';
import { Location } from '../locations/entities/location.entity';
import { Category } from '../taxonomy/entities/category.entity';
import { Tag } from '../taxonomy/entities/tag.entity';
import { Cohort } from '../taxonomy/entities/cohort.entity';
import { Activity } from '../activities/entities/activity.entity';
import { Project } from '../projects/entities/project.entity';
import { User } from '../users/entities/user.entity';
import { OrganizationMembership } from '../users/entities/organization-membership.entity';
import { AuditLog } from '../common/entities/audit-log.entity';
import { OrgsService } from './orgs.service';
import { OrgsController } from './orgs.controller';
import { OrgMasterDataService } from './org-master-data.service';
import { OrgScopeGuard } from '../auth/org-scope.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Organization,
      Location,
      Category,
      Tag,
      Cohort,
      VisitorFeature,
      Activity,
      Project,
      User,
      OrganizationMembership,
      AuditLog,
    ]),
  ],
  controllers: [OrgsController],
  providers: [OrgsService, OrgMasterDataService, OrgScopeGuard],
  exports: [OrgsService],
})
export class OrgsModule {}
