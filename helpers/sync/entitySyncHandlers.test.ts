import { cloudAPI } from '../api'
import { syncDocument, syncPolicy, syncReminder } from './entitySyncHandlers'
import {
  markPolicySynced,
  markPolicySyncError,
  removePolicyAfterSync,
} from '../../store/slices/policiesSlice'
import {
  markReminderSynced,
  markReminderSyncError,
  removeReminderAfterSync,
} from '../../store/slices/remindersSlice'
import {
  markDocumentSynced,
  markDocumentSyncError,
  removeDocumentAfterSync,
} from '../../store/slices/documentsSlice'

jest.mock('@/helpers/sync/SyncManager', () => ({
  syncManager: {
    markForSync: jest.fn(),
    setStore: jest.fn(),
  },
}))
const buildStore = () => {
  const dispatch = jest.fn()
  return { dispatch } as any
}

describe('entitySyncHandlers', () => {
  beforeEach(() => {
    jest.resetAllMocks()
  })

  describe('syncPolicy', () => {
    it('marks policy synced when update succeeds', async () => {
      const store = buildStore()
      const policy = { id: 'p1' }
      jest.spyOn(cloudAPI, 'updatePolicy').mockResolvedValue({ success: true })

      await syncPolicy(policy, store)

      expect(cloudAPI.updatePolicy).toHaveBeenCalledWith(policy)
      expect(store.dispatch).toHaveBeenCalledWith(markPolicySynced('p1'))
    })

    it('marks policy error when update fails', async () => {
      const store = buildStore()
      const policy = { id: 'p1' }
      jest
        .spyOn(cloudAPI, 'updatePolicy')
        .mockResolvedValue({ success: false, error: 'fail' })

      await syncPolicy(policy, store)

      expect(store.dispatch).toHaveBeenCalledWith(markPolicySyncError('p1'))
    })
  })

  describe('syncReminder', () => {
    it('deletes reminder then removes locally when delete succeeds', async () => {
      const store = buildStore()
      const reminder = { id: 'r1', locallyDeleted: true }
      jest.spyOn(cloudAPI, 'deleteReminder').mockResolvedValue({ success: true })

      await syncReminder(reminder, store)

      expect(cloudAPI.deleteReminder).toHaveBeenCalledWith('r1')
      expect(store.dispatch).toHaveBeenCalledWith(removeReminderAfterSync('r1'))
    })

    it('marks error when delete fails', async () => {
      const store = buildStore()
      const reminder = { id: 'r1', locallyDeleted: true }
      jest
        .spyOn(cloudAPI, 'deleteReminder')
        .mockResolvedValue({ success: false, error: 'fail' })

      await syncReminder(reminder, store)

      expect(store.dispatch).toHaveBeenCalledWith(markReminderSyncError('r1'))
    })
  })

  describe('syncDocument', () => {
    it('marks document synced when update succeeds', async () => {
      const store = buildStore()
      const document = { id: 'd1' }
      jest.spyOn(cloudAPI, 'updateDocument').mockResolvedValue({ success: true })

      await syncDocument(document, store)

      expect(cloudAPI.updateDocument).toHaveBeenCalledWith(document)
      expect(store.dispatch).toHaveBeenCalledWith(markDocumentSynced('d1'))
    })

    it('marks error when update fails', async () => {
      const store = buildStore()
      const document = { id: 'd1' }
      jest
        .spyOn(cloudAPI, 'updateDocument')
        .mockResolvedValue({ success: false, error: 'fail' })

      await syncDocument(document, store)

      expect(store.dispatch).toHaveBeenCalledWith(markDocumentSyncError('d1'))
    })
  })
})
