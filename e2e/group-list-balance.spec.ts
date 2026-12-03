import { Page } from '@playwright/test'
import { addExpense, createGroup, setActiveUser, uniqueSuffix } from './app'
import { expect, test } from './fixtures'
import { money } from './ui'

/**
 * Issue #6: each card of the group list shows the user's own balance in that
 * group. Like the total card, it reads `<groupId>-activeUser` from
 * localStorage, so each test only sees the groups it visited.
 */

function groupCard(page: Page, name: string) {
  return page
    .getByRole('listitem')
    .filter({ has: page.getByRole('link', { name, exact: true }) })
}

test('shows what each group owes you, or what you owe it', async ({ page }) => {
  const owedName = `E2E List Owed ${uniqueSuffix()}`
  const owed = await createGroup(page, {
    name: owedName,
    participants: ['Alice', 'Bob'],
  })
  // Alice pays 100 split evenly, so she is owed 50.
  await addExpense(page, owed, {
    title: 'Hotel',
    amount: '100',
    paidBy: 'Alice',
  })

  const oweName = `E2E List Owe ${uniqueSuffix()}`
  const owe = await createGroup(page, {
    name: oweName,
    participants: ['Alice', 'Bob'],
  })
  // Bob pays 24 split evenly, so Alice owes 12.
  await addExpense(page, owe, { title: 'Taxi', amount: '24', paidBy: 'Bob' })

  await setActiveUser(page, owed, 'Alice')
  await setActiveUser(page, owe, 'Alice')

  await page.goto('/groups')

  await expect(groupCard(page, owedName)).toContainText(
    `You are owed ${money(50)}`,
  )
  await expect(groupCard(page, oweName)).toContainText(`You owe ${money(12)}`)
})

test('writes out that a settled group is settled', async ({ page }) => {
  const name = `E2E List Settled ${uniqueSuffix()}`
  const groupId = await createGroup(page, {
    name,
    participants: ['Alice', 'Bob'],
  })
  // Alice pays for herself only, so nobody owes anybody.
  await addExpense(page, groupId, {
    title: 'Coffee',
    amount: '10',
    paidBy: 'Alice',
    paidFor: ['Alice'],
  })
  await setActiveUser(page, groupId, 'Alice')

  await page.goto('/groups')

  await expect(groupCard(page, name)).toContainText('All settled up')
})

test('shows no balance in a group where you have not said who you are', async ({
  page,
}) => {
  const name = `E2E List Anonymous ${uniqueSuffix()}`
  const groupId = await createGroup(page, {
    name,
    participants: ['Alice', 'Bob'],
  })
  await addExpense(page, groupId, {
    title: 'Lunch',
    amount: '40',
    paidBy: 'Alice',
  })

  await page.goto('/groups')

  const card = groupCard(page, name)
  // The participant count only exists once the group details have loaded.
  await expect(card.getByTestId('participant-count')).toHaveText('2')
  await expect(card).not.toContainText(/owe|settled/)
})
