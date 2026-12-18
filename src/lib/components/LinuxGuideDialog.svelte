<script lang="ts" module>
	/**
	 * What the car's computer is, which decides which Linux goes on it and how. The same two
	 * the CLI supports (`officialLinux` in its src/core/linux/distro.ts).
	 */
	type Computer = 'pi' | 'pc';

	const computers = [
		{ value: 'pi', label: 'Raspberry Pi' },
		{ value: 'pc', label: 'PC (x64)' }
	] as const;

	/** A program that writes Linux onto a card or stick, and where it is downloaded. */
	interface Flasher {
		name: string;
		url: string;
	}

	const piImager: Flasher = {
		name: 'Raspberry Pi Imager',
		url: 'https://www.raspberrypi.com/software/'
	};
	const rufus: Flasher = { name: 'Rufus', url: 'https://rufus.ie/' };
	const etcher: Flasher = { name: 'balenaEtcher', url: 'https://etcher.balena.io/' };

	/** Debian's download page, which offers the netinst image for a 64-bit PC first. */
	const debianUrl = 'https://www.debian.org/download';

	/** How SmartifyOS goes onto it once Linux is there, which changes a few of the steps. */
	export type Route = 'usb' | 'network';

	const routes = [
		{ value: 'usb', label: 'USB stick' },
		{ value: 'network', label: 'Network' }
	] as const;

	/** The computer and the way picked last, remembered for next time. */
	const computerKey = 'linuxGuide.computer';
	const routeKey = 'linuxGuide.route';

	function remembered<T extends string>(key: string, values: readonly T[], fallback: T): T {
		try {
			const value = localStorage.getItem(key);
			return values.find((v) => v === value) ?? fallback;
		} catch {
			return fallback;
		}
	}

	function remember(key: string, value: string) {
		try {
			localStorage.setItem(key, value);
		} catch {
			// Only a convenience.
		}
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import BookOpen from '~icons/lucide/book-open';
	import Download from '~icons/lucide/download';
	import HardDriveDownload from '~icons/lucide/hard-drive-download';
	import Network from '~icons/lucide/network';
	import { coversViewport } from '#lib/attachments.ts';
	import { commands } from '#lib/commands.ts';
	import { editor } from '#lib/state/editor.svelte.ts';
	import Button from './ui/Button.svelte';
	import Segmented from './ui/Segmented.svelte';

	/**
	 * How to get Linux onto the car's computer, step by step, before the installer goes on it:
	 * which Linux, and which program writes it onto a card or stick on this computer. Neither
	 * the editor nor the CLI writes it, this only says what to download and what to pick.
	 * Opened from the Export menu, the start screen, the network login, and after exporting an
	 * installer. `route` is how it was opened (a stick just exported, the network login), and
	 * otherwise the one picked last.
	 */
	let { exported = false, route: given }: { exported?: boolean; route?: Route } = $props();

	const platform = window.smartify.platform;
	/** Rufus is the one made for this on Windows, balenaEtcher works the same everywhere else. */
	const flasher = platform === 'win32' ? rufus : etcher;

	let computer = $state<Computer>(remembered(computerKey, ['pi', 'pc'], 'pi'));
	// svelte-ignore state_referenced_locally
	let route = $state<Route>(
		given ?? (exported ? 'usb' : remembered(routeKey, ['usb', 'network'], 'usb'))
	);

	$effect(() => remember(computerKey, computer));

	const canExport = $derived(!exported && !!editor.project && !editor.busy && !!editor.cli?.found);

	function close() {
		editor.linuxGuide = undefined;
	}

	function exportInstaller() {
		close();
		void editor.runTask(commands.exportInstaller());
	}

	function installOverNetwork() {
		close();
		editor.carLoginDialog = { kind: 'installer' };
	}

	function onKey(event: KeyboardEvent) {
		if (event.key === 'Escape') close();
	}
</script>

<svelte:window onkeydown={onKey} />

<div
	{@attach coversViewport}
	class="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-6 backdrop-blur-[3px]"
	role="dialog"
	aria-modal="true"
	aria-labelledby="linux-guide-title"
>
	<div class="flex max-h-full w-full max-w-[36rem] flex-col rounded-2xl shadow-dialog glass">
		<header class="flex flex-col gap-3 px-6 pt-6 pb-4">
			<div class="flex flex-col gap-1.5">
				<h2 id="linux-guide-title" class="flex items-center gap-2 text-base font-semibold">
					<BookOpen class="size-4 text-muted" /> Get your car's computer ready
				</h2>
				<p class="text-muted">
					SmartifyOS runs on Linux, so the car's computer needs that first. All it takes is a free
					program that writes Linux onto a memory card or USB stick, once per car.
				</p>
			</div>
			<div class="field-grid">
				<span class="text-muted">The car's computer</span>
				<Segmented label="What the car's computer is" options={computers} bind:value={computer} />
				<span class="text-muted">SmartifyOS goes on</span>
				<Segmented
					label="How SmartifyOS goes onto it"
					options={routes}
					bind:value={() => route, (value) => remember(routeKey, (route = value))}
				/>
			</div>
		</header>

		<ol class="selectable flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-6 pb-5">
			{#if computer === 'pi'}
				{@render step(1, `Download ${piImager.name}`, piSteps1)}
				{@render step(2, "Write Raspberry Pi OS Lite onto the Pi's card", piSteps2)}
				{@render step(3, 'Fill in the settings it offers', piSteps3)}
				{@render step(4, 'Start the Pi', piSteps4)}
				{@render install(5)}
			{:else}
				{@render step(1, 'Download Debian 13', pcSteps1)}
				{@render step(2, `Download ${flasher.name}`, pcSteps2)}
				{@render step(3, 'Write the Debian installer onto a USB stick', pcSteps3)}
				{@render step(4, "Install Debian on the car's computer", pcSteps4)}
				{@render step(5, 'Leave the desktop out', pcSteps5)}
				{@render install(6)}
			{/if}
		</ol>

		<div class="flex justify-end gap-2 border-t border-line px-6 py-4">
			{#if canExport && route === 'usb'}
				<Button size="sm" onclick={exportInstaller}>
					<HardDriveDownload /> Export installer
				</Button>
			{:else if canExport}
				<Button size="sm" onclick={installOverNetwork}>
					<Network /> Install over the network
				</Button>
			{/if}
			<!-- svelte-ignore a11y_autofocus -->
			<Button variant="primary" size="sm" autofocus onclick={close}>Done</Button>
		</div>
	</div>
</div>

{#snippet number(value: number)}
	<span
		class="grid size-6 shrink-0 place-items-center rounded-full border border-line bg-tint text-[13px] font-medium"
	>
		{value}
	</span>
{/snippet}

{#snippet step(value: number, title: string, body: Snippet)}
	<li class="flex gap-3">
		{@render number(value)}
		<div class="flex min-w-0 flex-1 flex-col gap-1.5">
			<span class="font-medium">{title}</span>
			{@render body()}
		</div>
	</li>
{/snippet}

{#snippet link(url: string, text: string)}
	<a
		href={url}
		target="_blank"
		rel="noreferrer"
		class="flex items-center gap-2 self-start font-medium text-accent hover:underline"
	>
		<Download class="size-4" />
		{text}
	</a>
{/snippet}

<!-- A Raspberry Pi: Raspberry Pi Imager writes Raspberry Pi OS Lite and its settings. -->

{#snippet piSteps1()}
	<p class="text-muted">Raspberry Pi's own program for this. It downloads Linux by itself.</p>
	{@render link(piImager.url, `Download ${piImager.name}`)}
{/snippet}

{#snippet piSteps2()}
	<p class="text-muted">
		Plug the Pi's SD card into this computer (or its NVMe drive, in a USB case). In
		{piImager.name} pick your Raspberry Pi, then
		<b class="text-fg">Raspberry Pi OS (other)</b> and
		<b class="text-fg">Raspberry Pi OS Lite (64-bit)</b>, then the card. Everything on the card is
		erased.
	</p>
{/snippet}

{#snippet piSteps3()}
	<p class="text-muted">
		Pick a username and password, SmartifyOS runs as that user. Add your Wi-Fi too, unless the Pi
		has a network cable: installing SmartifyOS needs the internet.
		{#if route === 'network'}
			Keep the hostname it offers in mind (<code class="font-mono">raspberrypi</code>, say), and
			under <b class="text-fg">Services</b> switch on <b class="text-fg">SSH</b> with a password, so SmartifyOS
			can go onto it over the network.
		{/if}
	</p>
{/snippet}

{#snippet piSteps4()}
	<p class="text-muted">
		{#if route === 'network'}
			Put the card back into the Pi and switch it on, it needs no screen for this. Give it a minute
			to start and join your network.
		{:else}
			Put the card back into the Pi, connect a screen and a keyboard, switch it on and log in with
			that username and password.
		{/if}
	</p>
{/snippet}

<!-- A PC: the Debian installer, written onto a USB stick. -->

{#snippet pcSteps1()}
	<p class="text-muted">
		The Linux SmartifyOS runs on. On Debian's download page, take the
		<b class="text-fg">64-bit PC netinst</b> file, which ends in
		<code class="font-mono">.iso</code>.
	</p>
	{@render link(debianUrl, 'Go to the Debian download page')}
{/snippet}

{#snippet pcSteps2()}
	<p class="text-muted">A free program that writes the Debian installer onto a USB stick.</p>
	{@render link(flasher.url, `Download ${flasher.name}`)}
{/snippet}

{#snippet pcSteps3()}
	<p class="text-muted">
		{#if flasher === rufus}
			Plug in a USB stick and open Rufus. Pick the stick under
			<b class="text-fg">Device</b>, press <b class="text-fg">SELECT</b> and pick the
			<code class="font-mono">.iso</code>, then <b class="text-fg">START</b>. When it asks how to
			write it, pick <b class="text-fg">DD Image mode</b>.
		{:else}
			Plug in a USB stick. In balenaEtcher pick <b class="text-fg">Flash from file</b> and the
			<code class="font-mono">.iso</code>, then <b class="text-fg">Select target</b>
			and the stick, then <b class="text-fg">Flash</b>.
			{#if platform === 'darwin'}
				If your Mac says afterwards that it cannot read the stick, press Eject, that is expected.
			{/if}
		{/if}
		Everything on the stick is erased{#if route === 'usb'}, so use another one than {exported
				? 'the one you just put the installer on'
				: "the one SmartifyOS's installer goes on"}{/if}.
	</p>
{/snippet}

{#snippet pcSteps4()}
	<p class="text-muted">
		Plug the stick into the car's computer and start it from the stick: right after switching it on,
		press the key that picks what it starts from (often F12, F11, F7 or Esc, it differs per
		computer). On the first screen pick
		<b class="text-fg">Graphical install</b>, then follow the installer. Connect it to the internet
		when it asks (a network cable is easiest, or pick your Wi-Fi), since installing SmartifyOS needs
		it later.
	</p>
	<p class="text-muted">
		When it asks for a root password, <b class="text-fg">leave it empty</b> and just press Continue. That
		lets the user you make next set everything up, and SmartifyOS runs as that user. Installing erases
		the drive of the car's computer.
	</p>
{/snippet}

{#snippet pcSteps5()}
	<p class="text-muted">
		When it asks what software to install, untick
		<b class="text-fg">Debian desktop environment</b> and <b class="text-fg">GNOME</b>, SmartifyOS
		brings its own screen.
		{#if route === 'network'}
			Leave <b class="text-fg">SSH server</b> ticked, so SmartifyOS can go onto it over the network.
		{/if}
		Once it restarts, take the stick out and log in.
	</p>
{/snippet}

<!-- The last step: the installer from a stick, or straight over the network. -->

{#snippet install(value: number)}
	{@render step(
		value,
		route === 'network' ? 'Install SmartifyOS over the network' : 'Install SmartifyOS',
		route === 'network' ? installOverNetworkSteps : installFromStick
	)}
{/snippet}

{#snippet exportMenu(choice: string)}
	{#if editor.project}
		In the Export menu pick <b class="text-fg">Installer</b>, then
		<b class="text-fg">{choice}</b>
	{:else}
		Once your car's app is made, pick <b class="text-fg">Installer</b>, then
		<b class="text-fg">{choice}</b> in the Export menu
	{/if}
{/snippet}

{#snippet installFromStick()}
	<p class="text-muted">
		{#if exported}
			Plug the stick with the installer into the car.
		{:else}
			{@render exportMenu('On a USB stick')} to put the installer on a stick, and plug it into the car.
		{/if}
		The car shows only a text screen where you are logged in, with nothing that opens the stick by itself,
		so type these two lines there:
	</p>
	<pre
		class="rounded-xl border border-line bg-tint px-3.5 py-2.5 font-mono text-[13px] text-fg">sudo mount /dev/sda1 /mnt
bash /mnt/smartify-os/install.sh</pre>
	<p class="text-muted">
		If the stick is not <code class="font-mono">sda1</code>, typing
		<code class="font-mono">lsblk</code> lists the drives (the stick is often
		<code class="font-mono">sdb1</code> on a computer with a SATA drive). It asks for your password once
		and starts straight into SmartifyOS when it is done.
	</p>
	{@render needsInternet()}
{/snippet}

{#snippet installOverNetworkSteps()}
	<p class="text-muted">
		{@render exportMenu('Over the network')}, and give it the username and password from before and
		the car's address.
		{#if computer === 'pi'}
			The address is the hostname with <code class="font-mono">.local</code> after it (<code
				class="font-mono">raspberrypi.local</code
			>, say). If that is not found, connect a screen, log in and type
			<code class="font-mono">hostname -I</code>, which shows it.
		{:else}
			Typing <code class="font-mono">hostname -I</code> on the car shows it.
		{/if}
		The car restarts into SmartifyOS once it is done.
	</p>
	{@render needsInternet()}
{/snippet}

{#snippet needsInternet()}
	<p class="text-muted">
		The car needs the internet while it installs, even when SmartifyOS was built on this computer:
		it downloads what SmartifyOS needs from Linux. Updates later usually need none.
	</p>
{/snippet}
