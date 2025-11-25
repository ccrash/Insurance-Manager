import { initialSync, manualSync } from './syncOperations'
import { cloudAPI } from '../api'
import { getLocalStoreData, mergeData } from './dataMerger'
import { setBulkDocuments } from '../../store/slices/documentsSlice'
import { setBulkPolicies } from '../../store/slices/policiesSlice'
import { setBulkReminders } from '../../store/slices/remindersSlice'
import {
  selectIsCloudSyncEnabled,
  setSyncError,
  setSyncing,
  setSyncSuccess,
} from '../../store/slices/syncSlice'

jest.mock('@/helpers/sync', () => ({
  syncManager: {
    markForSync: jest.fn(),
    setStore: jest.fn(),
  },
}))

jest.mock('../api', () => ({
  cloudAPI: {
    download: jest.fn(),
    upload: jest.fn(),
  },
}))

jest.mock('./dataMerger', () => ({
  getLocalStoreData: jest.fn(),
  mergeData: jest.fn(),
}))

jest.mock('../../store/slices/documentsSlice', () => ({
  setBulkDocuments: jest.fn(() => ({ type: 'setBulkDocuments' })),
}))

jest.mock('../../store/slices/policiesSlice', () => ({
  setBulkPolicies: jest.fn(() => ({ type: 'setBulkPolicies' })),
}))

jest.mock('../../store/slices/remindersSlice', () => ({
  setBulkReminders: jest.fn(() => ({ type: 'setBulkReminders' })),
}))

jest.mock('../../store/slices/syncSlice', () => ({
  selectIsCloudSyncEnabled: jest.fn(),
  setSyncError: jest.fn(() => ({ type: 'setSyncError' })),
  setSyncing: jest.fn(() => ({ type: 'setSyncing' })),
  setSyncSuccess: jest.fn(() => ({ type: 'setSyncSuccess' })),
}))

const mockDispatch = jest.fn()
const buildStore = (state: any) => ({
  getState: jest.fn(() => state),
  dispatch: mockDispatch,
} as any)

describe('syncOperations', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(selectIsCloudSyncEnabled as jest.Mock).mockReturnValue(true)
  })

  describe('initialSync', () => {
    it('returns error when cloud sync is disabled', async () => {
      ;(selectIsCloudSyncEnabled as jest.Mock).mockReturnValue(false)
      const store = buildStore({})

      const result = await initialSync(store)

      expect(result).toEqual({ success: false, error: 'Cloud sync not enabled' })
      expect(mockDispatch).not.toHaveBeenCalled()
    })

    it('downloads, merges, uploads, and dispatches success', async () => {
      const store = buildStore({})
      ;(cloudAPI.download as jest.Mock).mockResolvedValue({
        success: true,
        data: { from: 'cloud' },
      })
      ;(getLocalStoreData as jest.Mock).mockReturnValue({ from: 'local' })
      ;(mergeData as jest.Mock).mockReturnValue({
        policies: [{ id: 'p1' }],
        documents: [{ id: 'd1' }],
        reminders: [{ id: 'r1' }],
      })
      ;(cloudAPI.upload as jest.Mock).mockResolvedValue({ success: true })

      const result = await initialSync(store)

      expect(result).toEqual({ success: true })
      expect(setSyncing).toHaveBeenCalled()
      expect(setBulkPolicies).toHaveBeenCalledWith([{ id: 'p1' }])
      expect(setBulkDocuments).toHaveBeenCalledWith([{ id: 'd1' }])
      expect(setBulkReminders).toHaveBeenCalledWith([{ id: 'r1' }])
      expect(cloudAPI.upload).toHaveBeenCalledWith({
        policies: [{ id: 'p1' }],
        documents: [{ id: 'd1' }],
        reminders: [{ id: 'r1' }],
      })
      expect(setSyncSuccess).toHaveBeenCalled()
    })

    it('dispatches sync error when download fails', async () => {
      const store = buildStore({})
      ;(cloudAPI.download as jest.Mock).mockResolvedValue({
        success: false,
        error: 'fail',
      })

      const result = await initialSync(store)

      expect(result.success).toBe(false)
      expect(setSyncError).toHaveBeenCalled()
    })

    it('dispatches sync error when upload fails', async () => {
      const store = buildStore({})
      ;(cloudAPI.download as jest.Mock).mockResolvedValue({
        success: true,
        data: { from: 'cloud' },
      })
      ;(getLocalStoreData as jest.Mock).mockReturnValue({ from: 'local' })
      ;(mergeData as jest.Mock).mockReturnValue({ merged: true })
      ;(cloudAPI.upload as jest.Mock).mockResolvedValue({
        success: false,
        error: 'upload fail',
      })

      const result = await initialSync(store)

      expect(result.success).toBe(false)
      expect(setSyncError).toHaveBeenCalled()
    })
  })

  describe('manualSync', () => {
    it('returns error when cloud sync disabled', async () => {
      ;(selectIsCloudSyncEnabled as jest.Mock).mockReturnValue(false)
      const store = buildStore({})

      const result = await manualSync(store, jest.fn())

      expect(result).toEqual({ success: false, error: 'Cloud sync not enabled' })
      expect(mockDispatch).not.toHaveBeenCalled()
    })

    it('syncs pending items then uploads local data', async () => {
      const store = buildStore({})
      const pendingSync = jest.fn().mockResolvedValue(undefined)
      ;(getLocalStoreData as jest.Mock).mockReturnValue({ local: true })
      ;(cloudAPI.upload as jest.Mock).mockResolvedValue({ success: true })

      const result = await manualSync(store, pendingSync)

      expect(result).toEqual({ success: true })
      expect(pendingSync).toHaveBeenCalled()
      expect(cloudAPI.upload).toHaveBeenCalledWith({ local: true })
      expect(setSyncSuccess).toHaveBeenCalled()
    })

    it('dispatches sync error when upload fails', async () => {
      const store = buildStore({})
      const pendingSync = jest.fn().mockResolvedValue(undefined)
      ;(getLocalStoreData as jest.Mock).mockReturnValue({ local: true })
      ;(cloudAPI.upload as jest.Mock).mockResolvedValue({
        success: false,
        error: 'fail',
      })

      const result = await manualSync(store, pendingSync)

      expect(result.success).toBe(false)
      expect(setSyncError).toHaveBeenCalled()
    })
  })
})
