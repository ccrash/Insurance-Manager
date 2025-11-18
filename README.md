# React Native Insurance App – Technical Challenge

## Overview
As part of the interview process for the **Senior React Native Engineer** role at GoCompare, this challenge will give you an opportunity to demonstrate your skills in React Native, TypeScript, and clean architecture.

Your task is to build a **React Native insurance management app** that allows users to manage insurance policies, documents, and reminders.  

We are not expecting a production-ready app. Instead, focus on **code quality, structure, testing, and your problem-solving approach**.

---

## Core / Essential Features
- **Insurance Types**
  - Car
  - Van
  - Motorbike
  - House

- **Policy Management**
  - Add, edit, and delete insurance policies
  - View policy details
  - Track renewal dates

- **Document Management**
  - Upload documents via:
    - Camera (take a photo)
    - Photo library (select from gallery)

- **Reminders & Notifications**
  - Add, Edit, Delete per policy
  
- **Offline-First**
  - Policies accessible offline
  - Network errors handled
 
---
## Optional
- **Document Management**
  - Persist, View Delete and download documents
  - Categorize and store document history

- **Reminders & Notifications**
  - Way to trigger Reminders / Notifications
  - Custom reminders (e.g., MOT, tax)

- **Offline-First**
  - Handle loss of network throughtout the app (Sync when back online)
 
- **Use your imagination**
  - What would you add? Have some fun.

---

## Technical Requirements
- **React Native (Expo)**
- **TypeScript** with strong type safety
- **Redux Toolkit** for state management
- **React Navigation**
- **AsyncStorage** for local persistence
- **Jest & React Native Testing Library** for testing

### Architecture Expectations
- Apply **Clean Architecture** principles
- Implement a **generic API layer** supporting all insurance types
- Use a **normalized Redux store**
- Create a **reusable component library** and design system
- Include robust **error handling** and **loading states**

---

## Bonus (Optional)
- Real-time sync
- Advanced filtering and search
- Animations and accessibility improvements

---

## Sample Policy Interface

```ts
interface InsurancePolicy {
  id: string;
  type: 'car' | 'van' | 'motorbike' | 'house';
  provider: string;
  policyNumber: string;
  startDate: string;
  endDate: string;
  premium: number;
  coverage: Record<string, any>;
  documents: Document[];
  reminders: Reminder[];
}
