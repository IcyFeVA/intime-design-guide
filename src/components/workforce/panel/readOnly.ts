/**
 * Marks a read-only field's input, so the global input hover (`styles/global.css`) leaves it alone. The theme marks read-only text, number and
 * date inputs; a Select that isn't searchable is a read-only input either way, so read-only Selects get it here.
 */
export const READ_ONLY_INPUT = 'read-only-input'

/** A Select's `readOnly`, plus the mark when it is */
export const readOnlySelect = (readOnly: boolean | undefined) => ({ readOnly, classNames: readOnly ? { input: READ_ONLY_INPUT } : undefined })
