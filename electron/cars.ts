import { safeStorage } from 'electron';
import type { CarLogin, SavedCar } from '../shared/api.ts';
import { read, update } from './store.ts';

/**
 * The car each project goes onto over the network (the CLI's `export --ssh`): who logs in
 * where, and the password when the user asked for it to be remembered. The password is only
 * ever kept encrypted with Electron's `safeStorage` (the Keychain, DPAPI, or the Linux
 * keyring), and never goes to the window: it goes straight to the CLI, in its environment.
 */

/** The variable the CLI reads the password from, see `src/core/export/ssh.ts` in the CLI. */
export const passwordVariable = 'SMARTIFY_OS_SSH_PASSWORD';

/** Whether there is a safe place for a password. A Linux without a keyring has none. */
export function canRemember(): boolean {
	if (!safeStorage.isEncryptionAvailable()) return false;
	return process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text';
}

/** The login used last for this project. */
export function savedCar(project: string | undefined): SavedCar | undefined {
	const saved = project ? read().cars?.[project] : undefined;
	if (!saved) return undefined;
	return { user: saved.user, address: saved.address, passwordSaved: !!saved.password };
}

/**
 * Remembers this login for the project (the password only when asked to, and forgotten when
 * not), and returns the password the CLI gets: the one typed, or else the one remembered.
 * Undefined logs in with this computer's SSH keys.
 */
export function useCar(project: string | undefined, login: CarLogin): string | undefined {
	const before = project ? read().cars?.[project] : undefined;
	const remember = login.remember && canRemember();
	let kept: string | undefined;
	if (remember) {
		kept = login.password
			? safeStorage.encryptString(login.password).toString('base64')
			: before?.password;
	}
	if (project) {
		update((stored) => {
			stored.cars = {
				...stored.cars,
				[project]: { user: login.user, address: login.address, ...(kept ? { password: kept } : {}) }
			};
		});
	}
	if (login.password) return login.password;
	if (!remember || !before?.password) return undefined;
	try {
		return safeStorage.decryptString(Buffer.from(before.password, 'base64'));
	} catch {
		// Kept by another user, or the keyring changed: as good as none.
		return undefined;
	}
}
