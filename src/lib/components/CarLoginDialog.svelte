<script lang="ts">
	import BookOpen from '~icons/lucide/book-open';
	import Network from '~icons/lucide/network';
	import Wifi from '~icons/lucide/wifi';
	import { coversViewport } from '#lib/attachments.ts';
	import { commands } from '#lib/commands.ts';
	import { editor } from '#lib/state/editor.svelte.ts';
	import Button from './ui/Button.svelte';
	import Switch from './ui/Switch.svelte';

	/**
	 * Asks how to log into the car over the network before an installer or update goes straight
	 * onto it (the CLI's `export installer --ssh` and `export update --ssh`): the user, the
	 * address, and the password, which can be remembered for next time (electron/cars.ts). The
	 * rest, like where SmartifyOS is built, the CLI asks in the task dialog as it does for a stick.
	 */
	let { kind }: { kind: 'installer' | 'update' } = $props();

	let user = $state('');
	let address = $state('');
	let password = $state('');
	let remember = $state(true);
	/** Whether a password is remembered for this car, which an empty field then stands for. */
	let saved = $state(false);
	let canRemember = $state(true);

	void window.smartify.cars.saved().then((car) => {
		if (!car) return;
		user ||= car.user;
		address ||= car.address;
		saved = car.passwordSaved;
		remember = car.passwordSaved;
	});
	void window.smartify.cars.canRemember().then((can) => {
		canRemember = can;
		if (!can) remember = false;
	});

	const ready = $derived(!!user.trim() && !!address.trim() && !editor.busy);

	/** Someone pasting `pi@192.168.1.20` into the address gets both fields filled. */
	function splitAddress() {
		const at = address.lastIndexOf('@');
		if (at <= 0) return;
		user = address.slice(0, at).trim();
		address = address.slice(at + 1).trim();
	}

	function go() {
		splitAddress();
		if (!ready) return;
		const car = { user: user.trim(), address: address.trim(), password, remember };
		// Before closing: `kind` comes from the editor's state, which closing clears.
		const task =
			kind === 'installer' ? commands.installOverNetwork(car) : commands.updateOverNetwork(car);
		close();
		void editor.runTask(task);
	}

	function close() {
		editor.carLoginDialog = undefined;
	}

	function openGuide() {
		close();
		editor.linuxGuide = { route: 'network' };
	}

	function onKey(event: KeyboardEvent) {
		if (event.key === 'Escape') close();
	}

	const field =
		'h-10 min-w-0 rounded-control border border-input bg-tint px-3 outline-none placeholder:text-faint focus:border-primary/70 focus:ring-2 focus:ring-primary/25';
</script>

<svelte:window onkeydown={onKey} />

<div
	{@attach coversViewport}
	class="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-6 backdrop-blur-[3px]"
	role="dialog"
	aria-modal="true"
	aria-labelledby="car-login-title"
>
	<form
		class="flex max-h-full w-full max-w-[32rem] flex-col rounded-2xl shadow-dialog glass"
		onsubmit={(event) => {
			event.preventDefault();
			go();
		}}
	>
		<div class="flex items-start gap-3.5 px-6 pt-6 pb-2">
			<span
				class="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-bg text-muted"
			>
				{#if kind === 'installer'}<Network class="size-5" />{:else}<Wifi class="size-5" />{/if}
			</span>
			<div class="flex flex-col gap-1">
				<h2 id="car-login-title" class="text-base font-semibold">
					{kind === 'installer' ? 'Install over the network' : 'Update over the network'}
				</h2>
				<p class="text-[13px] text-muted">
					{#if kind === 'installer'}
						Sets up a car on the same network as this computer, with no USB stick. The car needs
						Linux with its SSH server on it first, and the car restarts into SmartifyOS once it is
						done.
					{:else}
						Puts your car's app as it is now onto a car on the same network, with no USB stick. The
						car runs the new version right after.
					{/if}
				</p>
			</div>
		</div>

		<div class="flex min-h-0 flex-col gap-5 overflow-auto px-6 py-4">
			<div class="grid grid-cols-[2fr_3fr] gap-3">
				<label class="flex min-w-0 flex-col gap-2">
					<span class="font-medium">Username</span>
					<!-- svelte-ignore a11y_autofocus -->
					<input
						bind:value={user}
						placeholder="pi"
						autofocus
						autocomplete="off"
						spellcheck="false"
						class={field}
					/>
				</label>
				<label class="flex min-w-0 flex-col gap-2">
					<span class="font-medium">Address</span>
					<input
						bind:value={address}
						placeholder="192.168.1.20"
						autocomplete="off"
						spellcheck="false"
						class={field}
						onchange={splitAddress}
					/>
				</label>
			</div>
			<p class="-mt-3 text-[13px] text-muted">
				The ones you log in with on the car. Typing <code class="font-mono">hostname -I</code> there shows
				its address.
			</p>

			<label class="flex flex-col gap-2">
				<span class="font-medium">Password</span>
				<input
					bind:value={password}
					type="password"
					placeholder={saved ? 'Remembered' : ''}
					autocomplete="off"
					class={field}
				/>
				<span class="text-[13px] text-muted">
					It also lets SmartifyOS install what it needs there.
					{#if !saved}Leave it empty to log in with this computer's SSH key.{/if}
				</span>
			</label>

			<div class="flex items-center gap-3">
				<span class="flex flex-1 flex-col">
					<span class="font-medium">Remember the password</span>
					<span class="text-[13px] text-muted">
						{canRemember
							? 'Kept safe by this computer, for this car only.'
							: 'This computer has no safe place to keep it.'}
					</span>
				</span>
				<Switch bind:checked={remember} label="Remember the password" disabled={!canRemember} />
			</div>
		</div>

		<div class="flex items-center gap-2 border-t border-line px-6 py-4">
			{#if kind === 'installer'}
				<span class="min-w-0 flex-1">
					<Button variant="ghost-muted" size="sm" onclick={openGuide}>
						<BookOpen /> No Linux on it yet?
					</Button>
				</span>
			{:else}
				<span class="flex-1"></span>
			{/if}
			<Button size="sm" onclick={close}>Cancel</Button>
			<Button variant="primary" size="sm" type="submit" disabled={!ready}>
				{kind === 'installer' ? 'Install' : 'Update'}
			</Button>
		</div>
	</form>
</div>
