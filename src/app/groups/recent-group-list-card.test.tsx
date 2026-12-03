import { RecentGroupListCard } from '@/app/groups/recent-group-list-card'
import {
  archiveGroup,
  getArchivedGroups,
} from '@/app/groups/recent-groups-helpers'
import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'

// next-intl is ESM-only, which Jest does not transform inside node_modules.
// The card only looks labels up, so the key itself is enough to find them.
jest.mock('next-intl', () => ({
  useLocale: () => 'en-US',
  useTranslations: () => (key: string) => key,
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
