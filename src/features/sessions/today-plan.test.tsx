import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from '@/app/routes'
import { StorageProvider } from '@/app/storage-provider'
import { createRepositories, HybridDatabase } from '@/db'
import { openDatabase } from '@/db/database'

let counter = 0

function renderAt(path: string, now: Date) {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
  const init = async () => {
    const db = new HybridDatabase(`phase6-${counter++}`)
    await openDatabase(db, now)
    return { repositories: createRepositories(db) }
  }
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <StorageProvider init={init}>
      <RouterProvider router={router} />
    </StorageProvider>,
  )
  return router
}

const TUE_SEP_29 = new Date(2026, 8, 29, 9, 0)
const WED_SEP_30 = new Date(2026, 8, 30, 9, 0)
const THU_OCT_1 = new Date(2026, 9, 1, 9, 0)

afterEach(() => {
  vi.useRealTimers()
})

describe('Today', () => {
  it('shows date, week, today’s sessions in order and a tomorrow preview', async () => {
    renderAt('/', TUE_SEP_29)
    expect(
      await screen.findByText('Tuesday 29 Sep · Confirm knee/tissue response'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: /^Today ·\s?Easy 35 min/ }),
    ).toBeInTheDocument()
    const cards = await screen.findAllByRole('article')
    expect(cards.map((c) => c.getAttribute('aria-label'))).toEqual([
      'RUN Easy 35 min',
      'MOB Mobility + Core B',
    ])
    expect(screen.getByText(/Tomorrow · Wed, Sep 30/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Start workout/i })).not.toBeInTheDocument()
  })

  it('completes ICE with one tap, no form, and can undo', async () => {
    renderAt('/', WED_SEP_30)
    const card = await screen.findByRole('article', { name: 'ICE Ice Hockey' })
    await userEvent.click(within(card).getByRole('button', { name: 'Mark as complete' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await within(card).findByText('Completed')).toBeInTheDocument()
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }))
    expect(await within(card).findByText('Planned')).toBeInTheDocument()
  })

  it('records football from the Thursday run form and shows the run as replaced', async () => {
    renderAt('/', THU_OCT_1)
    const card = await screen.findByRole('article', {
      name: 'RUN Recovery/Easy 25–30 min or football',
    })
    await userEvent.click(within(card).getByRole('button', { name: 'Mark as complete' }))
    const form = await screen.findByRole('dialog', { name: 'Log Recovery/Easy 25–30 min' })
    await userEvent.click(within(form).getByRole('switch', { name: /Replaced with football/ }))
    expect(within(form).queryByLabelText(/Distance/)).not.toBeInTheDocument()
    await userEvent.click(within(form).getByRole('button', { name: 'Save' }))
    expect(await within(card).findByText('Replaced with football.')).toBeInTheDocument()
    expect(within(card).getByText('Completed')).toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: 'Mark as complete' })).not.toBeInTheDocument()
  })

  it('offers football only on the Thursday either/or run', async () => {
    renderAt('/', TUE_SEP_29)
    const card = await screen.findByRole('article', { name: 'RUN Easy 35 min' })
    await userEvent.click(within(card).getByRole('button', { name: 'Mark as complete' }))
    const form = await screen.findByRole('dialog', { name: 'Log Easy 35 min' })
    expect(within(form).queryByRole('switch', { name: /football/ })).not.toBeInTheDocument()
  })

  it('opens the logging form for a run instead of changing status', async () => {
    renderAt('/', TUE_SEP_29)
    const card = await screen.findByRole('article', { name: 'RUN Easy 35 min' })
    await userEvent.click(within(card).getByRole('button', { name: 'Mark as complete' }))
    expect(await screen.findByRole('dialog', { name: 'Log Easy 35 min' })).toBeInTheDocument()
    expect(within(card).getByText('Planned')).toBeInTheDocument()
  })

  it('skips with a required reason and can undo the skip', async () => {
    renderAt('/', TUE_SEP_29)
    const card = await screen.findByRole('article', { name: 'RUN Easy 35 min' })
    await userEvent.click(within(card).getByRole('button', { name: 'Skip workout' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Save skip' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a reason.')
    await userEvent.click(screen.getByRole('button', { name: 'Work' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save skip' }))
    expect(await within(card).findByText('Skipped · Work')).toBeInTheDocument()
    expect(within(card).getByText('Skipped')).toBeInTheDocument()

    await userEvent.click(within(card).getByRole('button', { name: 'Undo skip' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Undo skip' }))
    await waitFor(() => expect(within(card).getByText('Planned')).toBeInTheDocument())
  })
})

describe('Gym locker', () => {
  const MON_NOV_30 = new Date(2026, 10, 30, 7, 0)

  it('shows on a gym day and saves, edits and clears the number', async () => {
    renderAt('/', MON_NOV_30)
    const row = await screen.findByRole('button', { name: 'Gym locker, add number' })
    await userEvent.click(row)
    const input = await screen.findByLabelText('Locker number')
    expect(input).toHaveAttribute('inputmode', 'numeric')
    await userEvent.type(input, '12a34')
    expect(input).toHaveValue('1234')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    const saved = await screen.findByRole('button', { name: 'Gym locker 1234, edit' })

    await userEvent.click(saved)
    const edit = await screen.findByLabelText('Locker number')
    await userEvent.clear(edit)
    await userEvent.type(edit, '7')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Gym locker 7, edit' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Clear' }))
    expect(
      await screen.findByRole('button', { name: 'Gym locker, add number' }),
    ).toBeInTheDocument()
  })

  it('shows the week progress in the hero stripe and the day as a timeline', async () => {
    renderAt('/', new Date(2026, 11, 1, 7, 0))
    const bar = await screen.findByRole('progressbar', { name: 'This week' })
    expect(bar.getAttribute('aria-valuetext')).toMatch(/^\d+ of \d+ sessions done this week$/)
    expect(screen.getByRole('heading', { name: 'Your day' })).toBeInTheDocument()
  })

  it('is not shown on a day without gym work', async () => {
    renderAt('/', new Date(2026, 11, 1, 7, 0))
    expect((await screen.findAllByText('Bike 30 min')).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: /Gym locker/ })).not.toBeInTheDocument()
  })
})

describe('Session detail', () => {
  it('shows no actions for future sessions', async () => {
    renderAt('/session/w03-mon-leg', TUE_SEP_29)
    expect(await screen.findByRole('heading', { name: 'Leg Strength' })).toBeInTheDocument()
    expect(screen.getByText('Planned for Mon, Oct 5')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mark as complete' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Skip workout' })).not.toBeInTheDocument()
  })

  it('shows the immutable prescription and the seeded Sep 22 result separately', async () => {
    renderAt('/session/w01-tue-run', TUE_SEP_29)
    expect(await screen.findByRole('heading', { name: 'Easy 30 min' })).toBeInTheDocument()
    expect(screen.getByText('Completed')).toBeInTheDocument()
    expect(screen.getByText('4.50 km')).toBeInTheDocument()
    expect(screen.getByText('≈ 6:45 /km')).toBeInTheDocument()
    expect(screen.getByText('30 min easy; run-walk allowed')).toBeInTheDocument()
  })
})

describe('Plan', () => {
  it('navigates weeks and opens a day sheet leading to the session', async () => {
    const router = renderAt('/plan', TUE_SEP_29)
    expect(await screen.findByText('Week 2 · Sep 28 – Oct 4')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Next week' }))
    expect(await screen.findByText('Week 3 · Oct 5 – Oct 11')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /^Wednesday, October 7/ }))
    const sheet = await screen.findByRole('dialog', { name: 'Wednesday, October 7' })
    await userEvent.click(within(sheet).getByRole('button', { name: /Ice Hockey/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/session/w03-wed-ice'))

    await userEvent.click(await screen.findByRole('button', { name: 'Back' }))
    expect(await screen.findByText('Week 3 · Oct 5 – Oct 11')).toBeInTheDocument()
  })

  it('reflects logged status in the week strip', async () => {
    renderAt('/plan?day=2026-09-22', TUE_SEP_29)
    expect(
      await screen.findByRole('button', {
        name: /^Tuesday, September 22: RUN completed, MOB planned/,
      }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(await screen.findByText('Week 2 · Sep 28 – Oct 4')).toBeInTheDocument()
  })
})
