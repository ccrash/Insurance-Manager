import React, { Component, ErrorInfo, ReactNode } from 'react'
import { View, Text, TouchableOpacity, ScrollView } from 'react-native'

interface Props {
  children: ReactNode
  fallback?: (error: Error, resetError: () => void) => ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

/**
 * Error Boundary component to catch and handle React errors gracefully
 * Wraps route sections to prevent entire app crashes
 */
class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
    }
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log error to console in development
    console.error('ErrorBoundary caught an error:', error, errorInfo)

    // TODO: Send to error reporting service (e.g., Sentry, Bugsnag)
    // reportError(error, errorInfo)
  }

  resetError = (): void => {
    this.setState({
      hasError: false,
      error: null,
    })
  }

  render(): ReactNode {
    if (this.state.hasError && this.state.error) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.resetError)
      }

      // Default error UI
      return (
        <View className="flex-1 bg-white dark:bg-gray-900 justify-center items-center px-6">
          <View className="bg-red-50 dark:bg-red-900/20 rounded-lg p-6 w-full max-w-md">
            <Text className="text-2xl font-bold text-red-600 dark:text-red-400 mb-4">
              Something went wrong
            </Text>

            <Text className="text-gray-700 dark:text-gray-300 mb-4">
              An unexpected error occurred. You can try again or go back to the previous screen.
            </Text>

            {__DEV__ && (
              <ScrollView className="bg-gray-100 dark:bg-gray-800 rounded p-3 mb-4 max-h-40">
                <Text className="text-xs font-mono text-red-600 dark:text-red-400">
                  {this.state.error.name}: {this.state.error.message}
                </Text>
                {this.state.error.stack && (
                  <Text className="text-xs font-mono text-gray-600 dark:text-gray-400 mt-2">
                    {this.state.error.stack}
                  </Text>
                )}
              </ScrollView>
            )}

            <TouchableOpacity
              onPress={this.resetError}
              className="bg-blue-500 rounded-lg py-3 px-6 items-center active:opacity-80"
            >
              <Text className="text-white font-semibold">Try Again</Text>
            </TouchableOpacity>
          </View>
        </View>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary