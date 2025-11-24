import { cloudAPI } from './api'
import mockData from '../data/data.json'

describe('cloudAPI', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
    jest.restoreAllMocks()
  })

  const runDelay = () => jest.advanceTimersByTime(500)

  it('downloads initial mock data', async () => {
    const promise = cloudAPI.download()
    runDelay()
    const result = await promise

    expect(result.success).toBe(true)
    expect(result.data?.policies).toEqual(mockData.policies)
    expect(result.data?.documents).toEqual(mockData.documents)
    expect(result.data?.reminders).toEqual(mockData.reminders)
  })

  it('returns success for upload/update/delete helpers', async () => {
    const actions = [
      cloudAPI.upload({ policies: [], documents: [], reminders: [] }),
      cloudAPI.updatePolicy({}),
      cloudAPI.updateDocument({}),
      cloudAPI.updateReminder({}),
      cloudAPI.deletePolicy('pol-1'),
      cloudAPI.deleteDocument('doc-1'),
      cloudAPI.deleteReminder('rem-1')
    ]

    runDelay()
    const results = await Promise.all(actions)
    results.forEach(res => expect(res.success).toBe(true))
  })

  it('propagates errors when simulateNetworkDelay fails', async () => {
    jest
      .spyOn(global, 'setTimeout')
      .mockImplementation(() => {
        throw new Error('boom')
      })

    const result = await cloudAPI.upload({ policies: [], documents: [], reminders: [] })
    expect(result.success).toBe(false)
    expect(result.error).toContain('boom')
  })
})
