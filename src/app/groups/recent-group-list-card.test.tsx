import {
  MyBalance,
  RecentGroupListCard,
} from '@/app/groups/recent-group-list-card'
import {
  archiveGroup,
  getArchivedGroups,
} from '@/app/groups/recent-groups-helpers'
import { getCurrency } from '@/lib/currency'
import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'

// next-intl is ESM-only, which Jest does not transform inside node_modules.
// The card only looks labels up, so the key itself is enough to find them,
// followed by the amount when the label has one.
jest.mock('next-intl', () => ({
  useLocale: () => 'en-US',
  useTranslations: () => (key: string, values?: { amount?: string }) =>
    values?.amount ? `${key} ${values.amount}` : key,
}))
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}))

const group = { id: 'g1', name: 'Copenhague' }

function renderCard(isArchived: boolean) {
  const refreshGroupsFromStorage = jest.fn()
  render(
    <RecentGroupListCard
      group={group}
      isStarred={false}
      isArchived={isArchived}
      refreshGroupsFromStorage={refreshGroupsFromStorage}
    />,
  )
  return refreshGroupsFromStorage
}

function clickMenuItem(label: string) {
  // The "…" menu trigger is the last button of the card.
  const buttons = screen.getAllByRole('button')
  fireEvent.keyDown(buttons[buttons.length - 1], { key: 'Enter' })
  fireEvent.click(screen.getByRole('menuitem', { name: label }))
}

beforeEach(() => localStorage.clear())

// Issue #15: archiving or unarchiving only showed up after a page reload,
// because the list was never asked to read local storage back.
describe('RecentGroupListCard archive action', () => {
  it('refreshes the list after archiving a group', () => {
    const refresh = renderCard(false)
    clickMenuItem('archive')
    expect(getArchivedGroups()).toContain(group.id)
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('refreshes the list after unarchiving a group', () => {
    archiveGroup(group.id)
    const refresh = renderCard(true)
    clickMenuItem('unarchive')
    expect(getArchivedGroups()).not.toContain(group.id)
    expect(refresh).toHaveBeenCalledTimes(1)
  })
})

// Issue #6: each card shows the user's own balance in that group.
describe('RecentGroupListCard balance', () => {
  const euro = getCurrency('EUR')
  const dollar = getCurrency('USD')

  function renderWithBalance(myBalance?: MyBalance) {
    render(
      <RecentGroupListCard
        group={group}
        myBalance={myBalance}
        isStarred={false}
        isArchived={false}
        refreshGroupsFromStorage={jest.fn()}
      />,
    )
  }

  it('says what the group owes you, in the group currency', () => {
    renderWithBalance({ status: 'known', amount: 5311, currency: euro })
    expect(screen.getByText('owedToYou €53.11')).toBeInTheDocument()
  })

  it('says what you owe the group, without a minus sign', () => {
    renderWithBalance({ status: 'known', amount: -1200, currency: dollar })
    expect(screen.getByText('youOwe $12.00')).toBeInTheDocument()
  })

  it('writes out that a settled group is settled', () => {
    renderWithBalance({ status: 'known', amount: 0, currency: euro })
    expect(screen.getByText('settled')).toBeInTheDocument()
  })

  it('shows no balance line when you have not said who you are', () => {
    renderWithBalance(undefined)
    expect(screen.queryByText(/owedToYou|youOwe|settled/)).toBeNull()
  })
})
