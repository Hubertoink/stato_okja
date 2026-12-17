import { VisitorFeaturesController } from './visitor-features.controller';
import { VisitorFeature } from './entities/visitor-feature.entity';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from './entities/category.entity';
import { Tag } from './entities/tag.entity';
import { Cohort } from './entities/cohort.entity';
import { TaxonomyService } from './taxonomy.service';
import { TaxonomyController } from './taxonomy.controller';
import { AuditModule } from '../common/audit.module';
import { OrgsModule } from '../orgs/orgs.module';
import { OrgScopeGuard } from '../auth/org-scope.guard';

@Module({
  imports: [TypeOrmModule.forFeature([Category, Tag, Cohort, VisitorFeature]), AuditModule, OrgsModule],
  controllers: [TaxonomyController, VisitorFeaturesController],
  providers: [TaxonomyService, OrgScopeGuard],
  exports: [TaxonomyService],
})
export class TaxonomyModule {}
