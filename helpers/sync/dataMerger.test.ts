import type { Store } from '@reduxjs/toolkit'
import { getLocalStoreData, mergeData } from './dataMerger'
import type { RootState } from '../../store'

const buildMockStore = (state: RootState): Store<RootState> => {
  return {
    getState: () => state,
    dispatch: jest.fn(),
    subscribe: jest.fn(),
    replaceReducer: jest.fn(),
    [Symbol.observable]: jest.fn(),
  } as unknown as Store<RootState>
}

describe('dataMerger', () => {
  describe('getLocalStoreData', () => {
    it('returns policies and reminders excluding locallyDeleted but includes all documents', () => {
      const state = {
        policies: {
          allIds: ['p1', 'p2'],
          byId: {
            p1: { id: 'p1', locallyDeleted: false },
            p2: { id: 'p2', locallyDeleted: true },
          },
        },
        documents: {
          allIds: ['d1'],
          byId: { d1: { id: 'd1' } },
        },
        reminders: {
          allIds: ['r1', 'r2'],
          byId: {
            r1: { id: 'r1', locallyDeleted: false },
            r2: { id: 'r2', locallyDeleted: true },
          },
        },
      } as unknown as RootState

      const store = buildMockStore(state)
      const result = getLocalStoreData(store)

      expect(result.policies).toEqual([{ id: 'p1', locallyDeleted: false }])
      expect(result.documents).toEqual([{ id: 'd1' }])
      expect(result.reminders).toEqual([{ id: 'r1', locallyDeleted: false }])
    })
  })

  describe('mergeData', () => {
    const baseLocal = {
      policies: [],
      documents: [],
      reminders: [],
    }

    it('prefers newer items by lastModified for policies and reminders', () => {
      const local = {
        ...baseLocal,
        policies: [
          { id: 'p1', lastModified: '2024-01-01T00:00:00.000Z' },
        ],
        reminders: [
          { id: 'r1', lastModified: '2024-01-01T00:00:00.000Z' },
        ],
      }

      const cloud = {
        policies: [
          { id: 'p1', lastModified: '2024-01-02T00:00:00.000Z' },
        ],
        documents: [],
        reminders: [
          { id: 'r1', lastModified: '2023-12-31T00:00:00.000Z' },
        ],
      }

      const merged = mergeData(local, cloud)

      expect(merged.policies).toEqual([
        { id: 'p1', lastModified: '2024-01-02T00:00:00.000Z' },
      ])
      expect(merged.reminders).toEqual([
        { id: 'r1', lastModified: '2024-01-01T00:00:00.000Z' },
      ])
    })

    it('adds items only present in cloud and avoids duplicating documents', () => {
      const local = {
        ...baseLocal,
        documents: [{ id: 'd1' }],
      }
      const cloud = {
        policies: [{ id: 'p2', lastModified: '2024-02-01T00:00:00.000Z' }],
        documents: [{ id: 'd1' }, { id: 'd2' }],
        reminders: [{ id: 'r2', lastModified: '2024-02-01T00:00:00.000Z' }],
      }

      const merged = mergeData(local, cloud)

      expect(merged.policies).toEqual([{ id: 'p2', lastModified: '2024-02-01T00:00:00.000Z' }])
      expect(merged.documents).toEqual([{ id: 'd1' }, { id: 'd2' }])
      expect(merged.reminders).toEqual([{ id: 'r2', lastModified: '2024-02-01T00:00:00.000Z' }])
    })
  })
})
