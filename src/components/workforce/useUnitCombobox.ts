import { useEffect, useState } from 'react'
import { useCombobox } from '@mantine/core'

/** The combobox store and search for a unit list. When the list opens, the current unit is highlighted. */
export function useUnitCombobox() {
  const [search, setSearch] = useState('')
  const combobox = useCombobox({
    onDropdownClose: () => { combobox.resetSelectedOption(); setSearch('') },
    onDropdownOpen: () => combobox.focusSearchInput(),
  })
  const { dropdownOpened } = combobox
  useEffect(() => {
    if (!dropdownOpened) return
    const frame = requestAnimationFrame(() => combobox.selectActiveOption())
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the list opens
  }, [dropdownOpened])
  return { combobox, search, setSearch }
}

/** The key of a picked option (`unit:patrol` → `patrol`) */
export const unitKeyOf = (option: string) => option.slice(option.indexOf(':') + 1)
