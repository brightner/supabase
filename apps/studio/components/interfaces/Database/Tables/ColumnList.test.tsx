import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { noop } from 'lodash'
import { HttpResponse } from 'msw'
import { expect, test } from 'vitest'

import { ColumnList } from './ColumnList'
import { ENTITY_TYPE } from '@/data/entity-types/entity-type-constants'
import { customRender } from '@/tests/lib/custom-render'
import { addAPIMock } from '@/tests/lib/msw'
import { mockProjectGrantContext } from '@/tests/lib/project-grant-mocks'
import { RenderedRouteContext } from '@/tests/lib/route-aware-hooks'

test('returns focus to the column search when resetting an empty result', async () => {
  const user = userEvent.setup()
  mockProjectGrantContext({ ref: 'default' })
  const table = {
    id: 42,
    schema: 'public',
    name: 'deliveries',
    entity_type: ENTITY_TYPE.TABLE,
    primary_keys: [],
    relationships: [],
    columns: ['id', 'origin', 'destination'].map((name, index) => ({
      id: `42.${index + 1}`,
      name,
      data_type: 'text',
      format: 'text',
      is_nullable: true,
    })),
  }
  addAPIMock({
    method: 'post',
    path: '/platform/pg-meta/:ref/query',
    response: ({ request }) => {
      const key = new URL(request.url).searchParams.get('key')
      return HttpResponse.json<Array<{ entity: typeof table }>>(
        key === 'table-editor-42' ? [{ entity: table }] : []
      )
    },
  })

  customRender(
    <RenderedRouteContext.Provider value>
      <ColumnList onAddColumn={noop} onEditColumn={noop} onDeleteColumn={noop} />
    </RenderedRouteContext.Provider>,
    {
      initialUrl: '/project/default/database/tables/42',
      routeId: '/project/$ref/database/tables/$id',
    }
  )

  await screen.findByText('origin')
  const search = screen.getByPlaceholderText('Search for a column')
  await user.click(search)
  await user.paste('zzzz')
  await user.tab()
  await user.tab()
  await user.tab()
  expect(screen.getByRole('button', { name: 'Reset filter' })).toHaveFocus()
  await user.keyboard('{Enter}')

  expect(screen.getByText('destination')).toBeInTheDocument()
  expect(search).toHaveFocus()
  await user.keyboard('ori')
  expect(screen.getByText('origin')).toBeInTheDocument()
  expect(screen.queryByText('destination')).not.toBeInTheDocument()
})
