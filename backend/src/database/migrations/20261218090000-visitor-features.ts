import { MigrationInterface, QueryRunner, Table, TableColumn, TableIndex } from 'typeorm';

export class VisitorFeatures20261218090000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    if (!(await runner.hasTable('visitor_features'))) {
      const uuid = runner.connection.options.type === 'postgres' ? 'uuid' : 'varchar';
      await runner.createTable(
        new Table({
          name: 'visitor_features',
          columns: [
            {
              name: 'id',
              type: uuid,
              isPrimary: true,
              isGenerated: true,
              generationStrategy: 'uuid',
            },
            { name: 'orgId', type: uuid, isNullable: true },
            { name: 'name', type: 'varchar', length: '100' },
            { name: 'description', type: 'text', default: "''" },
            { name: 'kind', type: 'varchar', length: '20' },
            { name: 'options', type: 'text' },
            { name: 'projectId', type: uuid, isNullable: true },
            { name: 'activityType', type: 'varchar', isNullable: true },
            { name: 'active', type: 'boolean', default: true },
          ],
        }),
      );
      await runner.createIndex(
        'visitor_features',
        new TableIndex({
          name: 'IDX_visitor_features_orgId',
          columnNames: ['orgId'],
        }),
      );
    }
    if (!(await runner.hasColumn('activities', 'visitorFeatures'))) {
      await runner.addColumn(
        'activities',
        new TableColumn({ name: 'visitorFeatures', type: 'text', isNullable: true }),
      );
    }
  }

  async down(runner: QueryRunner) {
    await runner.dropColumn('activities', 'visitorFeatures');
    await runner.dropTable('visitor_features');
  }
}
