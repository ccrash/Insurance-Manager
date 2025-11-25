import { Document } from '@/types'
import { configureStore } from '@reduxjs/toolkit'
import reducer, {
  clearError,
  createDocument,
  deleteDocument,
  markDocumentSynced,
  markDocumentSyncError,
  removeDocumentAfterSync,
  selectAllDocuments,
  selectDocumentsByPolicyId,
  selectDocumentsError,
  selectDocumentsStatus,
  selectPendingSyncDocuments,
  setBulkDocuments,
  updateDocument
} from './documentsSlice'

jest.mock('@/helpers/sync/SyncManager', () => ({
  syncManager: {
    markForSync: jest.fn()
  }
}))

const { syncManager } = require('@/helpers/sync/SyncManager')

const baseDocument = (overrides: Partial<Document> = {}): Document => ({
  id: overrides.id ?? 'doc-1',
  policyId: overrides.policyId ?? 'policy-1',
  name: overrides.name ?? 'Doc',
  type: overrides.type ?? 'certificate',
  uri: overrides.uri ?? 'file://doc.pdf',
  mimeType: overrides.mimeType ?? 'application/pdf',
  size: overrides.size ?? 123,
  uploadedAt: overrides.uploadedAt ?? '2025-01-01T00:00:00Z',
  syncStatus: overrides.syncStatus ?? 'synced',
  lastModified: overrides.lastModified ?? '2025-01-01T00:00:00Z',
  locallyDeleted: overrides.locallyDeleted
})

const createStore = () =>
  configureStore({
    reducer: { documents: reducer }
  })

describe('documentsSlice', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.useFakeTimers().setSystemTime(new Date('2025-01-01T00:00:00Z'))
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('initial state and selectors', () => {
    const store = createStore()
    const state = store.getState()
    expect(selectAllDocuments(state as any)).toEqual([])
    expect(selectPendingSyncDocuments(state as any)).toEqual([])
    expect(selectDocumentsStatus(state as any)).toBe('idle')
    expect(selectDocumentsError(state as any)).toBeNull()
  })

  it('setBulkDocuments replaces state', () => {
    const store = createStore()
    const docs = [baseDocument({ id: 'bulk-1' }), baseDocument({ id: 'bulk-2' })]
    store.dispatch(setBulkDocuments(docs))
    const state = store.getState()
    expect(selectAllDocuments(state as any).map(d => d.id)).toEqual(['bulk-1', 'bulk-2'])
    expect(selectDocumentsStatus(state as any)).toBe('succeeded')
  })

  it('createDocument adds pending document and triggers sync', async () => {
    const store = createStore()
    await store.dispatch(
      createDocument({
        policyId: 'policy-1',
        name: 'New Doc',
        type: 'certificate',
        uri: 'file://new.pdf',
        mimeType: 'application/pdf',
        size: 10
      }) as any
    )
    const docs = selectAllDocuments(store.getState() as any)
    expect(docs).toHaveLength(1)
    expect(docs[0].syncStatus).toBe('pending')
    expect(syncManager.markForSync).toHaveBeenCalled()
  })

  it('updateDocument merges data, marks pending, and triggers sync', async () => {
    const store = createStore()
    const existing = baseDocument({ id: 'doc-1', name: 'Old' })
    store.dispatch(setBulkDocuments([existing]))

    await store.dispatch(updateDocument({ id: 'doc-1', name: 'Updated' }) as any)

    const updated = selectAllDocuments(store.getState() as any)[0]
    expect(updated.name).toBe('Updated')
    expect(updated.syncStatus).toBe('pending')
    expect(syncManager.markForSync).toHaveBeenCalled()
  })

  it('deleteDocument flags as locally deleted and pending', async () => {
    const store = createStore()
    const existing = baseDocument({ id: 'doc-1', locallyDeleted: false })
    store.dispatch(setBulkDocuments([existing]))

    await store.dispatch(deleteDocument('doc-1') as any)

    const state = store.getState()
    const deleted = (state as any).documents.byId['doc-1']
    expect(deleted.locallyDeleted).toBe(true)
    expect(deleted.syncStatus).toBe('pending')
    expect(syncManager.markForSync).toHaveBeenCalled()
  })

  it('markDocumentSynced and markDocumentSyncError update status', () => {
    const store = createStore()
    const doc = baseDocument({ id: 'doc-1', syncStatus: 'pending' })
    store.dispatch(setBulkDocuments([doc]))

    store.dispatch(markDocumentSynced('doc-1'))
    expect(selectAllDocuments(store.getState() as any)[0].syncStatus).toBe('synced')

    store.dispatch(markDocumentSyncError('doc-1'))
    expect(selectAllDocuments(store.getState() as any)[0].syncStatus).toBe('error')
  })

  it('removeDocumentAfterSync removes from state', () => {
    const store = createStore()
    store.dispatch(setBulkDocuments([baseDocument({ id: 'doc-1' })]))
    store.dispatch(removeDocumentAfterSync('doc-1'))
    expect(selectAllDocuments(store.getState() as any)).toHaveLength(0)
  })

  it('selectors filter by policy and pending status', () => {
    const store = createStore()
    store.dispatch(
      setBulkDocuments([
        baseDocument({ id: 'p1-a', policyId: 'p1', syncStatus: 'pending' }),
        baseDocument({ id: 'p1-b', policyId: 'p1', syncStatus: 'synced' }),
        baseDocument({ id: 'p2-a', policyId: 'p2', syncStatus: 'pending' }),
        baseDocument({ id: 'deleted', policyId: 'p1', locallyDeleted: true })
      ])
    )
    const state = store.getState()
    expect(selectDocumentsByPolicyId(state as any, 'p1').map(d => d.id)).toEqual(['p1-a', 'p1-b'])
    expect(selectPendingSyncDocuments(state as any).map(d => d.id)).toEqual(['p1-a', 'p2-a'])
  })

  it('clearError resets error', () => {
    const store = createStore()
    store.dispatch(setBulkDocuments([baseDocument()]))
    store.dispatch(markDocumentSyncError('doc-1'))
    store.dispatch(clearError())
    expect(selectDocumentsError(store.getState() as any)).toBeNull()
  })
})
