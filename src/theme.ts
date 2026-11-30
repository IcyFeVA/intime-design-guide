import { ActionIcon, Button, createTheme, NumberInput, Textarea, TextInput, type CSSVariablesResolver, type MantineColorsTuple } from '@mantine/core'
import { DatePickerInput } from '@mantine/dates'
import { brandPalettes, destructiveAction, neutralPalette } from './tokens/colors'
import { findTheme, isColorToken, mantineAliases, type ThemeDef } from './tokens/themes'
import { fontFamilies, fontSizes, headingScale } from './tokens/typography'
import { radius, shadows, spacing } from './tokens/scales'
import { navCssVariables } from './tokens/navigation'
import { scheduleCssVariables, scheduleDarkVariables, scheduleLightVariables } from './tokens/schedule'
import { workforceCssVariables } from './tokens/workforce'
import { biddingCssVariables } from './tokens/bidding'
import { calendarCssVariables, calendarDarkVariables, calendarLightVariables } from './tokens/calendar'
import { colorVisionCssVariables, colorVisionDarkVariables, colorVisionLightVariables } from './tokens/colorVision'

/**
 * Marks read-only fields' inputs (`.read-only-input`), so hover styles can leave them alone. Not on Select: one that
 * isn't searchable is a read-only input either way, so read-only Selects mark themselves (`readOnlySelect`).
 */
const readOnlyInput = (_theme: unknown, props: { readOnly?: boolean }) => (props.readOnly ? { input: 'read-only-input' } : {})

const toRecord = <T extends { name: string; value: string }>(items: T[]) =>
  Object.fromEntries(items.map((item) => [item.name, item.value]))

const colors: Record<string, MantineColorsTuple> = Object.fromEntries(
  [...brandPalettes, neutralPalette].map((palette) => [palette.key, palette.shades]),
)

const heading = (token: string) => {
  const style = headingScale.find((item) => item.token === token)!
  return { fontSize: `${style.size / 16}rem`, lineHeight: `${style.lineHeight / style.size}`, fontWeight: String(style.weight) }
}

/** Red filled or light buttons are destructive: they all get the error-light look from `destructiveAction`. */
const isDestructive = ({ color, variant }: { color?: string; variant?: string }) =>
  color === 'red' && (!variant || variant === 'filled' || variant === 'light')

/** Theme generated from `src/tokens/*`. Edit tokens, not this file, when Figma values change. */
export const theme = createTheme({
  primaryColor: 'intime',
  primaryShade: { light: 8, dark: 9 },
  colors,
  fontFamily: fontFamilies[0].stack,
  fontFamilyMonospace: fontFamilies[1].stack,
  fontSizes,
  defaultRadius: 'sm',
  radius: toRecord(radius),
  spacing: toRecord(spacing),
  shadows: toRecord(shadows),
  cursorType: 'pointer',
  focusRing: 'auto',
  headings: {
    fontFamily: fontFamilies[0].stack,
    fontWeight: '600',
    sizes: {
      h1: heading('h1'),
      h2: heading('h2'),
      h3: heading('h3'),
      h4: heading('h4'),
      h5: heading('h5'),
      h6: heading('h6'),
    },
  },
  components: {
    Tooltip: { defaultProps: { withArrow: true, openDelay: 150 } },
    Badge: { defaultProps: { radius: 'sm' } },
    Paper: { defaultProps: { radius: 'md' } },
    Card: { defaultProps: { radius: 'md' } },
    Button: Button.extend({
      vars: (_, props) => ({
        root: isDestructive(props)
          ? { '--button-bg': destructiveAction.background, '--button-hover': destructiveAction.hover, '--button-color': destructiveAction.text, '--button-bd': '1px solid transparent' }
          : {},
      }),
    }),
    ActionIcon: ActionIcon.extend({
      vars: (_, props) => ({
        root: isDestructive(props)
          ? { '--ai-bg': destructiveAction.background, '--ai-hover': destructiveAction.hover, '--ai-color': destructiveAction.text, '--ai-bd': '1px solid transparent' }
          : {},
      }),
    }),
    TextInput: TextInput.extend({ classNames: readOnlyInput }),
    Textarea: Textarea.extend({ classNames: readOnlyInput }),
    NumberInput: NumberInput.extend({ classNames: readOnlyInput }),
    DatePickerInput: DatePickerInput.extend({ classNames: readOnlyInput }),
  },
})

/** Exposes every exported theme token as a CSS variable plus Mantine/guide aliases. */
function schemeVariables(theme: ThemeDef): Record<string, string> {
  const token = (name: string) => theme.tokens[name].value
  const exported = Object.fromEntries(
    Object.values(theme.tokens)
      .filter((item) => isColorToken(item.name))
      .map((item) => [`--${item.name}`, item.value]),
  )
  return {
    ...exported,
    ...Object.fromEntries(mantineAliases.map(([cssVar, name]) => [cssVar, token(name)])),
  }
}

export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: { ...navCssVariables, ...scheduleCssVariables, ...workforceCssVariables, ...biddingCssVariables, ...calendarCssVariables, ...colorVisionCssVariables },
  light: { ...schemeVariables(findTheme('light')), ...scheduleLightVariables, ...calendarLightVariables, ...colorVisionLightVariables },
  dark: { ...schemeVariables(findTheme('dark')), ...scheduleDarkVariables, ...calendarDarkVariables, ...colorVisionDarkVariables },
})
