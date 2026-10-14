<script lang="ts">
	import type { MetaBind } from 'meta-bind-core/src';
	import type { MetaBindDate } from 'meta-bind-core/src/api/MetaBindDate';
	import Calender from 'meta-bind-core/src/fields/inputFields/fields/DatePicker/Calender.svelte';
	import { getMonthName } from 'meta-bind-core/src/utils/DatePickerUtils.js';

	let {
		mb,
		selectedDate,
		dateChangeCallback,
	}: {
		mb: MetaBind;
		selectedDate: MetaBindDate | null;
		dateChangeCallback: (date: MetaBindDate | null) => void;
	} = $props();

	let month = $state(0);
	let year = $state(0);

	// so that these change with props
	$effect(() => {
		if (selectedDate) {
			month = selectedDate.month();
			year = selectedDate.year();
		} else {
			const now = mb.dateParser.getDefaultDate();
			month = now.month();
			year = now.year();
		}
	});

	function nextMonth(): void {
		if (month === 11) {
			month = 0;
			year += 1;
			return;
		}
		month = month + 1;
	}

	function prevMonth(): void {
		if (month === 0) {
			month = 11;
			year -= 1;
			return;
		}
		month -= 1;
	}

	function changeYear(value: Event): void {
		const v = (value.target as HTMLInputElement).value;
		const vNum = Number.parseInt(v);
		if (!Number.isNaN(vNum)) {
			year = vNum;
		}
	}

	function onDateChange(date: MetaBindDate): void {
		selectedDate = date;
		dateChangeCallback(date);
	}

	function setDateToNull(): void {
		selectedDate = null;
		dateChangeCallback(null);
	}

	function setDateToCurrent(): void {
		selectedDate = mb.dateParser.getDefaultDate();
		dateChangeCallback(selectedDate);
	}
</script>

<div class="mb-date-picker">
	<div class="mb-date-picker-header">
		<button class="mb-date-picker-month-switch-button" onclick={prevMonth}>Prev</button>
		<div class="mb-date-picker-header-text">
			<span class="mb-date-picker-header-text-month">{getMonthName(month)}</span>
			<input class="mb-date-picker-header-text-year" type="number" value={year.toString()} oninput={changeYear} />
		</div>
		<button class="mb-date-picker-month-switch-button" onclick={nextMonth}>Next</button>
	</div>
	<Calender mb={mb} dateChange={onDateChange} month={month} year={year} selectedDate={selectedDate}></Calender>
	<div class="mb-date-picker-footer">
		<button class="mb-date-picker-util-button" onclick={setDateToNull}>Set no Date</button>
		<button class="mb-date-picker-util-button" onclick={setDateToCurrent}>Set to Now</button>
	</div>
</div>
