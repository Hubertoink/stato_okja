import { join } from 'node:path';
import { SystemDataController } from './system-data.controller';

describe('SystemDataController ZIP staging', () => {
  const request = { user: { id: 'admin', role: 'superadmin' } };
  const filename = 'system-data-import-' + 'a'.repeat(48) + '.zip';

  it('uses the generated staging filename for inspection and ignores client paths', () => {
    const inspectImportArchive = jest.fn();
    const controller = new SystemDataController({ inspectImportArchive } as never);
    controller.inspectImport(request, { filename, originalname: 'export.zip', path: 'other.zip' } as Express.Multer.File);
    expect(inspectImportArchive).toHaveBeenCalledWith(
      request.user, join(process.cwd(), '.tmp', 'system-data-imports', filename), 'export.zip',
    );
  });

  it.each(['../' + filename, 'folder/' + filename, 'export.zip'])('rejects invalid staging names (%s)', name => {
    const controller = new SystemDataController({} as never);
    const file = { filename: name } as Express.Multer.File;
    expect(() => controller.inspectImport(request, file)).toThrow('Ungültiger Importdateiname');
    expect(() => controller.importAll(request, file, {} as never)).toThrow('Ungültiger Importdateiname');
  });
});
