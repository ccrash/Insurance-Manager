# Insurance Manager

A modern, cross-platform mobile application built with React Native and Expo for managing insurance policies, documents, and reminders with offline-first capabilities.

![plot](./assets/screenshots/demo.gif)

## Features

### Policy Management
- **Multi-type Support**: Manage different types of insurance policies including:
  - Car insurance
  - Van insurance
  - Motorbike insurance
  - House insurance
- **Comprehensive Coverage Details**: Track coverage type, excess, no-claims discount, vehicle values, and more
- **Policy Status Tracking**: Easily identify active, expiring soon, and expired policies
- **Filtering & Sorting**: Advanced filtering by type, status, and search query with sorting options

### Document Management
- **Document Storage**: Attach multiple documents to each policy
- **Document Types**: Support for certificates, registration, schedules, add-ons, MOT, service records, and more
- **Image Capture**: Take photos directly from the app or select from gallery
- **Offline Access**: All documents stored locally for offline viewing

### Reminders & Alerts
- **Push Notifications**: Set reminders for renewals, MOT, tax, service, and custom events
- **Alert Dashboard**: View all upcoming and overdue reminders in one place
- **Customizable**: Add notes and enable/disable reminders as needed

### Offline-First Architecture
- **Redux Persist**: All data persisted locally using AsyncStorage
- **Sync Status Tracking**: Track sync status for policies, documents, and reminders
- **Works Offline**: Full functionality without internet connection

### UI/UX
- **Dark Mode**: Automatic dark mode support
- **Native Feel**: Platform-specific UI components
- **Haptic Feedback**: Enhanced touch interactions
- **Responsive Design**: Optimized for different screen sizes

## Tech Stack

- **Framework**: React Native 0.81.5 with React 19.1.0
- **Platform**: Expo SDK 54
- **Navigation**: Expo Router 6 with typed routes
- **State Management**: Redux Toolkit with Redux Persist
- **Styling**: TailwindCSS with NativeWind
- **Notifications**: Expo Notifications
- **Testing**: Jest with React Native Testing Library
- **TypeScript**: Full type safety

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Yarn package manager
- Expo Go app (for testing on physical device)
- iOS Simulator or Android Emulator (optional)

### Installation

1. Install dependencies:
```bash
yarn install
```

2. Start the development server:
```bash
yarn start
```

3. Run on specific platform:
```bash
yarn android  # Run on Android
yarn ios      # Run on iOS
yarn web      # Run on web
```

## Key Features Implementation

### Redux Store Architecture
The app uses normalized state management with separate slices for:
- **Policies**: Core insurance policy data
- **Documents**: Policy documents with local file URIs
- **Reminders**: Notification reminders linked to policies

### Offline-First Sync
All entities include:
- `syncStatus`: Track sync state (synced, pending, error)
- `lastModified`: Timestamp for conflict resolution
- `locallyDeleted`: Soft delete flag for sync reconciliation

### Type Safety
Comprehensive TypeScript types for:
- Insurance types (car, van, motorbike, house)
- Coverage types with type-specific fields
- Document and reminder types
- DTOs for create/update operations

## Testing

The project includes unit tests for components and utilities. Run tests with:

```bash
yarn test
```

Test coverage includes:
- Input components (text, multiline, datepicker)
- Policy type components
- List components
- Utility functions

## Permissions

The app requires the following permissions:
- **Camera**: To capture insurance documents
- **Photo Library**: To select existing photos
- **Notifications**: For policy renewal and reminder alerts

## License

Private project - Davide Melis - All rights reserved

## License

This project is licensed under a custom non-commercial license.

❗ Commercial use is prohibited  
❗ Use in AI/ML systems is strictly prohibited without permission