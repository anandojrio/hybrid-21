import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BookOpen, CalendarDays, ChartNoAxesColumn, History, Sun } from 'lucide-react'
import { BottomNav } from './bottom-nav'

const items = [
  { key: 'today', label: 'Today', href: '/', icon: Sun },
  { key: 'plan', label: 'Plan', href: '/plan', icon: CalendarDays },
  { key: 'history', label: 'History', href: '/history', icon: History },
  { key: 'stats', label: 'Stats', href: '/stats', icon: ChartNoAxesColumn },
  { key: 'library', label: 'Library', href: '/library', icon: BookOpen },
]

describe('BottomNav', () => {
  it('shows five destinations with accessible names, the active one labeled', () => {
    render(<BottomNav items={items} activeKey="plan" onSelect={() => undefined} />)
    const nav = screen.getByRole('navigation', { name: 'Main' })
    const links = screen.getAllByRole('link')
    expect(nav).toBeInTheDocument()
    expect(links.map((l) => l.getAttribute('aria-label'))).toEqual([
      'Today',
      'Plan',
      'History',
      'Stats',
      'Library',
    ])
    // Only the active tab shows its label; the rest are icon-only.
    expect(links.map((l) => l.textContent)).toEqual(['', 'Plan', '', '', ''])
    expect(screen.getByRole('link', { name: 'Plan' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Today' })).not.toHaveAttribute('aria-current')
  })

  it('reports the selected destination', async () => {
    const onSelect = vi.fn()
    render(<BottomNav items={items} activeKey="today" onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('link', { name: 'Stats' }))
    expect(onSelect).toHaveBeenCalledWith('stats', '/stats')
  })
})
