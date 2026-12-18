import type { Component } from 'svelte';
import BookOpen from '~icons/lucide/book-open';
import Cpu from '~icons/lucide/cpu';
import HardDriveDownload from '~icons/lucide/hard-drive-download';
import Network from '~icons/lucide/network';
import RefreshCw from '~icons/lucide/refresh-cw';
import Tablet from '~icons/lucide/tablet';
import TabletSmartphone from '~icons/lucide/tablet-smartphone';
import Usb from '~icons/lucide/usb';
import type { Project } from '../../shared/api.ts';
import { commands } from './commands.ts';
import { editor } from './state/editor.svelte.ts';

/**
 * What can be put on the car, for the Export menu and the inspector. The installer and the
 * update each go onto a USB stick or straight onto the car over the network, and a car whose
 * screen is a tablet gets an app or the tablet set up over its cable, so each is a group with a
 * page of their own in the menu. The firmware is one click.
 */
export interface ExportChoice {
	label: string;
	hint: string;
	icon: Component;
	start: () => void;
}

export interface ExportGroup {
	label: string;
	hint: string;
	icon: Component;
	/** The ways it goes onto the car. */
	choices: ExportChoice[];
	/** What else belongs with it, under a line (the guide to Linux for the installer). */
	extras?: ExportChoice[];
}

export type ExportEntry = ExportChoice | ExportGroup;

export const isGroup = (entry: ExportEntry): entry is ExportGroup => 'choices' in entry;

/** What there is to export for this car. */
export function exportsFor(project: Project | undefined): ExportEntry[] {
	const devices = (project?.devices.length ?? 0) > 0;
	return [installer, update, android, ...(devices ? [firmware] : [])];
}

const installer: ExportGroup = {
	label: 'Installer',
	hint: 'Sets up SmartifyOS on a new car',
	icon: HardDriveDownload,
	choices: [
		{
			label: 'On a USB stick',
			hint: 'Plug it into the car to install it',
			icon: Usb,
			start: () => void editor.runTask(commands.exportInstaller())
		},
		{
			label: 'Over the network',
			hint: 'Onto a car on your network, no stick',
			icon: Network,
			start: () => (editor.carLoginDialog = { kind: 'installer' })
		}
	],
	extras: [
		{
			label: "Get the car's computer ready",
			hint: 'Putting Linux on it first, step by step',
			icon: BookOpen,
			start: () => (editor.linuxGuide = {})
		}
	]
};

const update: ExportGroup = {
	label: 'Update',
	hint: 'For a car that runs SmartifyOS already',
	icon: RefreshCw,
	choices: [
		{
			label: 'On a USB stick',
			hint: 'The car offers to update once the stick is in',
			icon: Usb,
			start: () => void editor.runTask(commands.exportUpdate())
		},
		{
			label: 'Over the network',
			hint: 'The car runs the new version right after',
			icon: Network,
			start: () => (editor.carLoginDialog = { kind: 'update' })
		}
	]
};

const android: ExportGroup = {
	label: 'Android',
	hint: "For a tablet that is the car's screen",
	icon: TabletSmartphone,
	choices: [
		{
			label: 'Android app',
			hint: 'Your car as an app, to install on the tablet',
			icon: TabletSmartphone,
			start: () => void editor.runTask(commands.exportAndroid())
		},
		{
			label: 'Set up a tablet',
			hint: 'Plugged in here, so it starts into your car',
			icon: Tablet,
			start: () => void editor.runTask(commands.setUpTablet())
		}
	]
};

const firmware: ExportChoice = {
	label: 'Firmware',
	hint: 'New programs for your devices, on the CAN bus or on USB',
	icon: Cpu,
	start: () => void editor.runTask(commands.exportDevices())
};
