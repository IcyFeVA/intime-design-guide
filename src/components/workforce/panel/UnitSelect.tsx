import { Combobox, Input, InputBase } from '@mantine/core'
import { findUnit, findUnitByLabel } from '../data'
import { UnitDropdown } from '../UnitPicker'
import { unitKeyOf, useUnitCombobox } from '../useUnitCombobox'
import { READ_ONLY_INPUT } from './readOnly'
import classes from '../WorkforcePanel.module.css'

/**
 * The panel's Unit field: the header's unit list (search, then every unit as an indented tree, parents in bold with
 * how many units they hold), without Recently used. Any unit can be picked, parents included. The value is the
 * unit's name, as the segment stores it.
 */
export function UnitSelect({ value, onChange, placeholder, readOnly = false }: {
  value: string | null
  onChange: (value: string) => void
  placeholder?: string
  readOnly?: boolean
}) {
  const unitCombobox = useUnitCombobox()
  const { combobox } = unitCombobox
  const current = findUnitByLabel(value)
  return (
    <Combobox
      store={combobox}
      width={280}
      position="bottom-start"
      offset={4}
      onOptionSubmit={(picked) => {
        const label = findUnit(unitKeyOf(picked))?.label
        if (label && label !== value) onChange(label)
        combobox.closeDropdown()
        combobox.focusTarget()
      }}
    >
      <Combobox.Target targetType="button">
        <InputBase
          label="Unit"
          component="button"
          type="button"
          pointer
          classNames={{ input: readOnly ? `${classes.treeInput} ${READ_ONLY_INPUT}` : classes.treeInput }}
          rightSection={<Combobox.Chevron />}
          rightSectionPointerEvents="none"
          onClick={() => !readOnly && combobox.toggleDropdown()}
        >
          {value ?? <Input.Placeholder>{placeholder}</Input.Placeholder>}
        </InputBase>
      </Combobox.Target>
      <UnitDropdown {...unitCombobox} value={current?.key ?? null} withRecent={false} />
    </Combobox>
  )
}
