import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import type { ActivityType } from '../../common/enums';

export type VisitorFeatureKind = 'count' | 'binary' | 'distribution';

@Entity('visitor_features')
@Index('IDX_visitor_features_orgId', ['orgId'])
export class VisitorFeature {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: true })
  orgId!: string | null;

  @Column({ length: 100 })
  name!: string;

  @Column({ type: 'text', default: '' })
  description!: string;

  @Column({ type: 'varchar', length: 20 })
  kind!: VisitorFeatureKind;

  // Immutable once published. Counts on activities use these stable positions.
  @Column({ type: 'simple-json' })
  options!: string[];

  @Column({ type: 'uuid', nullable: true })
  projectId!: string | null;

  @Column({ type: 'varchar', nullable: true })
  activityType!: ActivityType | null;

  @Column({ default: true })
  active!: boolean;
}
