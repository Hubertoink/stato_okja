import { VisitorFeature } from '../taxonomy/entities/visitor-feature.entity';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrgsService } from './orgs.service';
import { Organization } from './entities/organization.entity';
import { Location } from '../locations/entities/location.entity';
import { Category } from '../taxonomy/entities/category.entity';
import { Tag } from '../taxonomy/entities/tag.entity';
import { Cohort } from '../taxonomy/entities/cohort.entity';
import { Activity } from '../activities/entities/activity.entity';
import { Project } from '../projects/entities/project.entity';
import { User } from '../users/entities/user.entity';
import { OrganizationMembership } from '../users/entities/organization-membership.entity';

type RepoMock<T extends object> = Partial<Record<keyof Repository<T>, jest.Mock>>;

describe('OrgsService taxonomy access', () => {
  let service: OrgsService;
  let orgRepo: RepoMock<Organization>;
  let categoryRepo: RepoMock<Category>;
  let tagRepo: RepoMock<Tag>;
  let cohortRepo: RepoMock<Cohort>;

  beforeEach(async () => {
    orgRepo = {
      find: jest.fn(),
      findOne: jest.fn(),
      findOneByOrFail: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    };
    categoryRepo = { find: jest.fn().mockResolvedValue([]) };
    tagRepo = { find: jest.fn().mockResolvedValue([]) };
    cohortRepo = { find: jest.fn().mockResolvedValue([]) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrgsService,
        { provide: getRepositoryToken(Organization), useValue: orgRepo },
        { provide: getRepositoryToken(Location), useValue: {} },
        { provide: getRepositoryToken(Category), useValue: categoryRepo },
        { provide: getRepositoryToken(Tag), useValue: tagRepo },
        { provide: getRepositoryToken(VisitorFeature), useValue: { find: jest.fn().mockResolvedValue([]) } },
        { provide: getRepositoryToken(Cohort), useValue: cohortRepo },
        { provide: getRepositoryToken(Activity), useValue: {} },
        { provide: getRepositoryToken(Project), useValue: {} },
        { provide: getRepositoryToken(User), useValue: {} },
        { provide: getRepositoryToken(OrganizationMembership), useValue: {} },
      ],
    }).compile();

    service = module.get(OrgsService);
  });

  it('updates only the selected module on the selected organization', async () => {
    (orgRepo.update as jest.Mock).mockResolvedValue({ affected: 1 });
    (orgRepo.findOneByOrFail as jest.Mock).mockResolvedValue({ id: 'child', logbookEnabled: false, surveysEnabled: true });
    await expect(service.updateModule('child', 'logbook', false)).resolves.toMatchObject({ logbookEnabled: false, surveysEnabled: true });
    expect(orgRepo.update).toHaveBeenCalledTimes(1);
    expect(orgRepo.update).toHaveBeenCalledWith('child', { logbookEnabled: false });
    expect(orgRepo.save).not.toHaveBeenCalled();
  });

  it('reads local module settings without consulting ancestors', async () => {
    (orgRepo.findOne as jest.Mock).mockResolvedValue({ id: 'child', parentId: 'parent', processesEnabled: false, logbookEnabled: false, surveysEnabled: true });
    await expect(service.moduleAccess('child')).resolves.toEqual({ orgId: 'child', processes: false, logbook: false, surveys: true });
    expect(orgRepo.findOne).toHaveBeenCalledTimes(1);
    expect(orgRepo.findOne).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'child' } }));
    expect(orgRepo.find).not.toHaveBeenCalled();
  });

  it('respects explicit local create lock for root organizations', async () => {
    (orgRepo.find as jest.Mock).mockResolvedValue([
      {
        id: 'root-org',
        name: 'Bobibo',
        parentId: null,
        taxonomySettings: {
          categories: { allowOwn: false, inheritAll: false, inheritedIds: [] },
        },
      },
    ]);

    await expect(service.canCreateOwnTaxonomy('root-org', 'categories')).resolves.toBe(false);
  });

  it('keeps root organizations open by default without explicit settings', async () => {
    (orgRepo.find as jest.Mock).mockResolvedValue([
      {
        id: 'root-org',
        name: 'Bobibo',
        parentId: null,
        taxonomySettings: null,
        childTaxonomyDefaults: null,
      },
    ]);

    await expect(service.canCreateOwnTaxonomy('root-org', 'categories')).resolves.toBe(true);
  });

  it('marks local taxonomy entries as read-only when own categories are locked', async () => {
    (orgRepo.find as jest.Mock).mockResolvedValue([
      {
        id: 'root-org',
        name: 'Bobibo',
        parentId: null,
        taxonomySettings: {
          categories: { allowOwn: false, inheritAll: false, inheritedIds: [] },
        },
        childTaxonomyDefaults: null,
      },
    ]);
    (categoryRepo.find as jest.Mock).mockResolvedValue([
      {
        id: 'cat-1',
        name: 'Beratung',
        orgId: 'root-org',
        active: true,
      },
    ]);

    await expect(service.listVisibleCategoriesForOrg('root-org')).resolves.toEqual([
      expect.objectContaining({
        id: 'cat-1',
        isInherited: false,
        canManage: false,
      }),
    ]);
  });

  it('accepts inherited categories and returns the same rejection for every invisible category', async () => {
    orgRepo.find!.mockResolvedValue([
      { id: 'parent', parentId: null },
      { id: 'child', parentId: 'parent', taxonomySettings: { categories: { inheritAll: true } } },
      { id: 'other', parentId: null },
    ]);
    categoryRepo.find!.mockResolvedValue([
      { id: 'inherited', name: 'Sport', orgId: 'parent' },
      { id: 'private', name: 'Intern', orgId: 'other' },
    ]);

    await expect(service.assertTaxonomyIdsVisibleForOrg('child', 'categories', ['inherited'])).resolves.toBeUndefined();
    for (const id of ['private', 'unknown']) {
      await expect(service.assertTaxonomyIdsVisibleForOrg('child', 'categories', ['inherited', id]))
        .rejects.toMatchObject({ message: 'Nicht erlaubte categories für diese Organisation.' });
    }
  });

  it('returns read-only permissions for locked child org admins', async () => {
    (orgRepo.find as jest.Mock).mockResolvedValue([
      {
        id: 'parent-org',
        name: 'Jugendhaus Bobibo',
        parentId: null,
        taxonomySettings: null,
        childTaxonomyDefaults: { allowChildAdminOverrides: false },
      },
      {
        id: 'child-org',
        name: 'Bubu',
        parentId: 'parent-org',
        taxonomySettings: null,
        childTaxonomyDefaults: null,
      },
    ]);

    const snapshot = await service.getChildTaxonomySettingsScoped('child-org', {
      role: 'org_admin',
      orgId: 'child-org',
    });

    expect(snapshot.ownAdminPolicy.allowChildAdminOverrides).toBe(false);
    expect(snapshot.permissions.canEditSelf).toBe(false);
    expect(snapshot.permissions.canEditChildDefaults).toBe(false);
  });

  it('blocks locked child org admins from updating their own taxonomy settings', async () => {
    (orgRepo.find as jest.Mock).mockResolvedValue([
      {
        id: 'parent-org',
        name: 'Jugendhaus Bobibo',
        parentId: null,
        taxonomySettings: null,
        childTaxonomyDefaults: { allowChildAdminOverrides: false },
      },
      {
        id: 'child-org',
        name: 'Bubu',
        parentId: 'parent-org',
        taxonomySettings: null,
        childTaxonomyDefaults: null,
      },
    ]);

    await expect(
      service.updateOrgTaxonomySettingsScoped(
        'child-org',
        {
          settings: {
            categories: { allowOwn: false, inheritAll: false, inheritedIds: [] },
          },
        },
        { role: 'org_admin', orgId: 'child-org' },
      ),
    ).rejects.toThrow('gesperrt');
  });

  it('requires an explicit membership to update a child organization configuration', async () => {
    const parentOrg = {
      id: 'parent-org',
      name: 'Jugendhaus Bobibo',
      parentId: null,
      taxonomySettings: null,
      childTaxonomyDefaults: { allowChildAdminOverrides: false },
    };
    const childOrg = {
      id: 'child-org',
      name: 'Bubu',
      parentId: 'parent-org',
      taxonomySettings: null,
      childTaxonomyDefaults: null,
    };
    (orgRepo.find as jest.Mock).mockResolvedValue([parentOrg, childOrg]);
    (orgRepo.save as jest.Mock).mockImplementation(async (value: unknown) => value);

    await expect(service.updateOrgTaxonomySettingsScoped(
      'child-org',
      {
        settings: {
          categories: { allowOwn: false, inheritAll: false, inheritedIds: [] },
        },
      },
      { role: 'org_admin', orgId: 'parent-org' },
    )).rejects.toThrow('Mitgliedschaft');
  });

  it('reports both direct children and full descendant cascade in the snapshot', async () => {
    (orgRepo.find as jest.Mock).mockResolvedValue([
      {
        id: 'parent-org',
        name: 'Jugendhaus Bobibo',
        parentId: null,
        path: 'parent-org',
        taxonomySettings: null,
        childTaxonomyDefaults: null,
      },
      {
        id: 'child-org',
        name: 'Bubu',
        parentId: 'parent-org',
        path: 'parent-org/child-org',
        taxonomySettings: null,
        childTaxonomyDefaults: null,
      },
      {
        id: 'grandchild-org',
        name: 'Ugu',
        parentId: 'child-org',
        path: 'parent-org/child-org/grandchild-org',
        taxonomySettings: null,
        childTaxonomyDefaults: null,
      },
    ]);

    const snapshot = await service.getChildTaxonomySettingsScoped('parent-org', {
      role: 'superadmin',
      orgId: null,
    });

    expect(snapshot.directChildCount).toBe(1);
    expect(snapshot.descendantCount).toBe(2);
    expect(snapshot.childCount).toBe(2);
  });
});
