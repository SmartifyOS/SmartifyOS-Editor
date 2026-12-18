<script lang="ts" module>
	import type { CodeProblems } from '../../../shared/cli.ts';

	/** Whether a log line's data is the errors of one package, see `CodeProblems`. */
	export function isCodeProblems(data: unknown): data is CodeProblems {
		const group = data as Partial<CodeProblems> | null | undefined;
		return Array.isArray(group?.problems) && group.package !== undefined;
	}
</script>

<script lang="ts">
	import VsCode from '~icons/mdi/microsoft-visual-studio-code';
	import { editor } from '#lib/state/editor.svelte.ts';
	import Button from './ui/Button.svelte';

	/**
	 * Every error a change ran into in one package. The ones in the car's app open in VS Code
	 * at their line, so nobody has to search for what still uses an extension.
	 */
	let { group }: { group: CodeProblems } = $props();

	/** Enough to see what it is about, the rest one click away. */
	const shownFirst = 6;
	let all = $state(false);

	const inApp = $derived(group.package === null);
	const shown = $derived(all ? group.problems : group.problems.slice(0, shownFirst));
	const more = $derived(group.problems.length - shown.length);
</script>

<ul class="flex flex-col gap-1.5">
	{#each shown as problem, index (index)}
		<li class="flex min-w-0 flex-col">
			{#if inApp}
				<Button
					variant="ghost"
					size="sm"
					class="-ml-2.5 self-start font-mono text-accent"
					label="Open it in VS Code at this line"
					onclick={() => editor.openInVsCode(undefined, problem.file, problem.line)}
				>
					<VsCode />
					{problem.file}:{problem.line}
				</Button>
			{:else}
				<span class="font-mono text-[13px] text-muted">{problem.file}:{problem.line}</span>
			{/if}
			<span class="text-[13px] break-words text-muted">{problem.message}</span>
		</li>
	{/each}
</ul>
{#if more > 0}
	<Button variant="ghost-muted" size="sm" class="-ml-2.5 self-start" onclick={() => (all = true)}>
		Show {more} more
	</Button>
{/if}
