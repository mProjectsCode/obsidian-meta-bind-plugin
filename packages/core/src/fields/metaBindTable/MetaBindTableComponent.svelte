<script lang="ts">
	import type { TableMountable } from 'meta-bind-core/src/fields/metaBindTable/TableMountable';
	import type { MetaBindTableRow } from 'meta-bind-core/src/fields/metaBindTable/TableMountable';
	import Button from 'meta-bind-core/src/utils/components/Button.svelte';
	import Icon from 'meta-bind-core/src/utils/components/Icon.svelte';
	import MountableComponent from 'meta-bind-core/src/utils/components/MountableComponent.svelte';

	const {
		table,
		tableHead = [],
	}: {
		table: TableMountable;
		tableHead?: string[];
	} = $props();

	let tableRows: MetaBindTableRow[] = $state([]);

	let invalid = $state(false);

	export function updateTable(cells: MetaBindTableRow[], invalidValue = false): void {
		invalid = invalidValue;
		tableRows = cells;
	}
</script>

<div class="mb-table-wrapper">
	<table class="mb-html-table">
		<thead>
			<tr>
				{#each tableHead as headCell, loopIndex (loopIndex)}
					<th>{headCell}</th>
				{/each}
				<th class="mb-html-table-button-cell"></th>
			</tr>
		</thead>
		<tbody>
			{#each tableRows as tableRow (tableRow.index)}
				<tr>
					{#if tableRow.isValid}
						{#each tableRow.cells as cell, loopIndex (loopIndex)}
							<td>
								<MountableComponent mountable={cell}></MountableComponent>
							</td>
						{/each}
					{:else}
						<td class="meta-bind-error" colspan={tableHead.length}> invalid data</td>
					{/if}

					<td class="mb-html-table-button-cell">
						<Button onclick={() => table.removeColumn(tableRow.index)}>
							<Icon mb={table.mb} iconName="x" />
						</Button>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

{#if invalid}
	<p class="meta-bind-error">This property must be a list to add rows.</p>
{/if}
<Button disabled={invalid} onclick={() => table.addColumn()}>Add Row</Button>
