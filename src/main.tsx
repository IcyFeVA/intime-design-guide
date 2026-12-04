import { StrictMode, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { MantineProvider, localStorageColorSchemeManager } from '@mantine/core'
import { DatesProvider } from '@mantine/dates'
import { createHashRouter, Navigate, RouterProvider } from 'react-router'
import '@mantine/core/styles.css'
import '@mantine/dates/styles.css'
import '@mantine/spotlight/styles.css'
import './styles/fonts.css'
import './styles/global.css'
import Layout from './components/Layout'
import NotFound from './pages/NotFound'
import { navPages, pages } from './content/pages'
import { SITE } from './content/flags'
import { cssVariablesResolver, theme } from './theme'

const colorSchemeManager = localStorageColorSchemeManager({ key: 'intime-guide-color-scheme' })

const router = createHashRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      ...pages.map((page) =>
        page.path === '/'
          // The preview site has no Overview: its home is its first page.
          ? { index: true, element: SITE === 'preview' ? <Navigate to={navPages[0].path} replace /> : createElement(page.component) }
          : { path: page.path.slice(1), element: createElement(page.component) },
      ),
      { path: '*', element: <NotFound /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MantineProvider
      theme={theme}
      defaultColorScheme="dark"
      colorSchemeManager={colorSchemeManager}
      cssVariablesResolver={cssVariablesResolver}
    >
      <DatesProvider settings={{ firstDayOfWeek: 1, consistentWeeks: true }}>
        <RouterProvider router={router} />
      </DatesProvider>
    </MantineProvider>
  </StrictMode>,
)
