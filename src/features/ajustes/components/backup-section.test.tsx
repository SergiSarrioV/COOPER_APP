import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { BackupSection } from './backup-section';

// use-backup wraps expo-document-picker / expo-file-system / expo-sharing —
// device I/O with no place in a component test. Mock it to a controllable
// surface so we can assert the section renders its rows and wires its taps.
const mockBackup = {
  lastBackupAt: null as string | null,
  busy: null as string | null,
  error: null as string | null,
  restored: false,
  candidate: null as unknown,
  exportBackup: jest.fn(),
  exportCsv: jest.fn(),
  pickRestoreFile: jest.fn(),
  confirmRestore: jest.fn(),
  cancelRestore: jest.fn(),
};

jest.mock('../hooks/use-backup', () => ({
  __esModule: true,
  useBackup: () => mockBackup,
}));

beforeEach(() => {
  Object.assign(mockBackup, {
    lastBackupAt: null,
    busy: null,
    error: null,
    restored: false,
    candidate: null,
  });
  mockBackup.exportBackup.mockClear();
  mockBackup.exportCsv.mockClear();
  mockBackup.pickRestoreFile.mockClear();
  mockBackup.confirmRestore.mockClear();
  mockBackup.cancelRestore.mockClear();
});

describe('BackupSection', () => {
  it('renders the three data actions and the "never backed up yet" hint', () => {
    renderWithProviders(<BackupSection />);

    expect(screen.getByText('Datos')).toBeOnTheScreen();
    expect(screen.getByText('Exportar copia de seguridad')).toBeOnTheScreen();
    expect(screen.getByText('Exportar movimientos (CSV)')).toBeOnTheScreen();
    expect(screen.getByText('Restaurar copia de seguridad')).toBeOnTheScreen();
    expect(screen.getByText('Aún no has hecho ninguna copia.')).toBeOnTheScreen();
  });

  it('calls the matching backup action when each row is tapped', () => {
    renderWithProviders(<BackupSection />);

    fireEvent.press(screen.getByLabelText('Exportar copia de seguridad'));
    expect(mockBackup.exportBackup).toHaveBeenCalledTimes(1);

    fireEvent.press(screen.getByLabelText('Exportar movimientos (CSV)'));
    expect(mockBackup.exportCsv).toHaveBeenCalledTimes(1);

    fireEvent.press(screen.getByLabelText('Restaurar copia de seguridad'));
    expect(mockBackup.pickRestoreFile).toHaveBeenCalledTimes(1);
  });

  it('shows the restore preview and confirms or cancels through it', () => {
    mockBackup.candidate = {
      preview: {
        movementCount: 3,
        firstDateISO: '2026-01-01',
        lastDateISO: '2026-07-01',
        budgetCount: 2,
        recurringCount: 1,
        exportedAt: '2026-07-08T10:00:00.000Z',
      },
    };
    renderWithProviders(<BackupSection />);

    expect(screen.getByText('Copia lista para restaurar')).toBeOnTheScreen();
    // The irreversible-replace warning is present before the user commits.
    expect(
      screen.getByText(/Restaurar sustituirá TODOS los datos actuales/),
    ).toBeOnTheScreen();

    fireEvent.press(screen.getByText('Restaurar'));
    expect(mockBackup.confirmRestore).toHaveBeenCalledTimes(1);

    fireEvent.press(screen.getByText('Cancelar'));
    expect(mockBackup.cancelRestore).toHaveBeenCalledTimes(1);
  });
});
