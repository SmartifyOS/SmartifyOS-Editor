import type { Component } from 'svelte';
import Cpu from '~icons/lucide/cpu';
import HardDriveDownload from '~icons/lucide/hard-drive-download';
import Network from '~icons/lucide/network';
import RefreshCw from '~icons/lucide/refresh-cw';
import Tablet from '~icons/lucide/tablet';
import TabletSmartphone from '~icons/lucide/tablet-smartphone';
import Wifi from '~icons/lucide/wifi';
import type { Project } from '../../shared/api.ts';
import { commands } from './commands.ts';
import { editor } from './state/editor.svelte.ts';
import type { TaskSpec } from './state/task.svelte.ts';

/**
 * What can be put on the car, for the Export menu and the inspector: onto a USB stick, straight
 * onto the car over the network, or onto a tablet that is the car's screen over its USB cable.
 */
export interface ExportChoice {
	label: string;
	hint: string;
	icon: Component;
	/** What it runs, or for one over the network, which it is (the car login dialog asks first). */
	action: { task: TaskSpec } | { overNetwork: 'installer' | 'update' };
	/** Only there for a car with devices that have a program. */
	needsDevices: boolean;
}

/** Starts one: its task, or the dialog asking how to log into the car first. */
export function startExport(choice: ExportChoice): void {
	if ('task' in choice.action) void editor.runTask(choice.action.task);
	else editor.carLoginDialog = { kind: choice.action.overNetwork };
}

/** The choices there are for this car. */
export function exportsFor(project: Project | undefined): ExportChoice[] {
	const devices = (project?.devices.length ?? 0) > 0;
	return exportChoices.filter((choice) => !choice.needsDevices || devices);
}

export const exportChoices: ExportChoice[] = [
	{
		label: 'Export installer',
		hint: 'A USB stick that sets up a new car',
		icon: HardDriveDownload,
		action: { task: commands.exportInstaller() },
		needsDevices: false
	},
	{
		label: 'Export update',
		hint: 'For a car that runs SmartifyOS already',
		icon: RefreshCw,
		action: { task: commands.exportUpdate() },
		needsDevices: false
	},
	{
		label: 'Install over the network',
		hint: 'Sets up a car on the same network, no USB stick',
		icon: Network,
		action: { overNetwork: 'installer' },
		needsDevices: false
	},
	{
		label: 'Update over the network',
		hint: 'The car runs the new version right after',
		icon: Wifi,
		action: { overNetwork: 'update' },
		needsDevices: false
	},
	{
		label: 'Export for Android',
		hint: 'Your car as an app, for a tablet that is its screen',
		icon: TabletSmartphone,
		action: { task: commands.exportAndroid() },
		needsDevices: false
	},
	{
		label: 'Set up a tablet',
		hint: 'Plugged in here, so it starts into your car',
		icon: Tablet,
		action: { task: commands.setUpTablet() },
		needsDevices: false
	},
	{
		label: 'Export firmware',
		hint: 'New firmware for your devices, on the CAN bus or on USB',
		icon: Cpu,
		action: { task: commands.exportDevices() },
		needsDevices: true
	}
];
