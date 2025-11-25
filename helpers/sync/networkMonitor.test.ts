import * as Network from 'expo-network'
import { NetworkMonitor } from './networkMonitor'

jest.mock('expo-network', () => ({
  getNetworkStateAsync: jest.fn(),
}))

const getNetworkStateAsync = Network.getNetworkStateAsync as jest.Mock

const flushMicrotasks = async () => {
  // Allow pending promises to resolve when using fake timers
  await Promise.resolve()
  await Promise.resolve()
}

describe('NetworkMonitor', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    jest.clearAllTimers()
    jest.resetAllMocks()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('invokes callback when transitioning from offline to online', async () => {
    const monitor = new NetworkMonitor()
    const callback = jest.fn()

    getNetworkStateAsync
      .mockResolvedValueOnce({ isConnected: false }) // initial check
      .mockResolvedValueOnce({ isConnected: true }) // after polling

    monitor.start(callback)
    await flushMicrotasks()

    expect(callback).not.toHaveBeenCalled()

    jest.advanceTimersByTime(1000)
    await flushMicrotasks()

    expect(callback).toHaveBeenCalledTimes(1)
    expect(monitor.getIsOnline()).toBe(true)
  })

  it('stops polling when stop is called', async () => {
    const monitor = new NetworkMonitor()
    const callback = jest.fn()

    getNetworkStateAsync.mockResolvedValue({ isConnected: true })

    monitor.start(callback)
    await flushMicrotasks()

    jest.advanceTimersByTime(1000)
    await flushMicrotasks()

    monitor.stop()

    jest.advanceTimersByTime(60000)
    await flushMicrotasks()

    // Only initial check + first scheduled check should have run
    expect(getNetworkStateAsync).toHaveBeenCalledTimes(2)
  })
})
