import * as Network from 'expo-network'

export type NetworkStateChangeCallback = (isOnline: boolean) => void

/**
 * Monitors network connectivity with exponential backoff polling
 */
export class NetworkMonitor {
  private isOnline = true
  private networkCheckInterval: NodeJS.Timeout | null = null
  private currentCheckInterval = 1000 // Start with 1 second
  private maxCheckInterval = 30000 // Max 30 seconds
  private onStateChange: NetworkStateChangeCallback | null = null

  /**
   * Start monitoring network state
   */
  start(callback: NetworkStateChangeCallback) {
    this.onStateChange = callback

    // Check initial network state
    this.checkNetworkState()

    // Start polling with incremental intervals
    this.scheduleNextNetworkCheck()
  }

  /**
   * Stop monitoring
   */
  stop() {
    if (this.networkCheckInterval) {
      clearTimeout(this.networkCheckInterval)
      this.networkCheckInterval = null
    }
    this.onStateChange = null
  }

  /**
   * Get current online status
   */
  getIsOnline(): boolean {
    return this.isOnline
  }

  /**
   * Schedule next network check with incremental interval
   */
  private scheduleNextNetworkCheck() {
    this.networkCheckInterval = setTimeout(() => {
      this.checkNetworkState()

      // Increase interval for next check (exponential backoff)
      this.currentCheckInterval = Math.min(
        this.currentCheckInterval * 2,
        this.maxCheckInterval
      )

      this.scheduleNextNetworkCheck()
    }, this.currentCheckInterval) as unknown as NodeJS.Timeout
  }

  /**
   * Check network state
   */
  private async checkNetworkState() {
    try {
      const networkState = await Network.getNetworkStateAsync()
      const wasOnline = this.isOnline
      this.isOnline = networkState.isConnected ?? false

      // When coming back online, reset interval and notify
      if (!wasOnline && this.isOnline) {
        console.log('Back online - triggering sync')
        this.currentCheckInterval = 1000 // Reset to 1 second when back online

        if (this.onStateChange) {
          this.onStateChange(true)
        }
      }
    } catch (error) {
      console.log('Failed to check network state:', error)
    }
  }
}