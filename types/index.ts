// Insurance Types
export type InsuranceType = 'car' | 'van' | 'motorbike' | 'house'

// Document Types
export type DocumentType =
  | 'certificate'
  | 'registration'
  | 'schedule'
  | 'addon'
  | 'mot'
  | 'service'
  | 'other'

// Reminder Types
export type ReminderType =
  | 'renewal'
  | 'mot'
  | 'tax'
  | 'service'
  | 'custom'

// Coverage Types
export type CoverageType =
  | 'comprehensive'
  | 'third_party_fire_theft'
  | 'third_party_only'
  | 'buildings_and_contents'
  | 'buildings_only'
  | 'contents_only'

// Base Coverage Interface
export interface BaseCoverage {
  type: CoverageType
  excess: number
  includes: string[]
}

// Vehicle Coverage (Car, Van, Motorbike)
export interface VehicleCoverage extends BaseCoverage {
  ncdYears?: number
  vehicleValue: number
}

export interface CarCoverage extends VehicleCoverage {
  driverAge: number
}

export interface VanCoverage extends VehicleCoverage {
  businessUse: boolean
  goodsInTransit?: number
}

export interface MotorbikeCoverage extends VehicleCoverage {
  engineCC: number
}

// Property Coverage (House)
export interface HouseCoverage extends BaseCoverage {
  buildingsAmount?: number
  contentsAmount?: number
  propertyType: 'detached' | 'semi_detached' | 'terraced' | 'flat' | 'bungalow'
}

// Union type for all coverage types
export type PolicyCoverage =
  | CarCoverage
  | VanCoverage
  | MotorbikeCoverage
  | HouseCoverage

// Sync status for offline-first functionality
export type SyncStatus = 'synced' | 'pending' | 'error'

// Document Entity
export interface Document {
  id: string
  policyId: string
  name: string
  type: DocumentType
  uri: string
  mimeType: string
  size: number
  uploadedAt: string
  syncStatus: SyncStatus
  lastModified: string
  locallyDeleted?: boolean
}

// Reminder Entity
export interface Reminder {
  id: string
  policyId: string
  title: string
  type: ReminderType
  date: string
  time?: string // Optional time in HH:MM format (24-hour)
  note?: string
  isEnabled: boolean
  createdAt: string
  syncStatus: SyncStatus
  lastModified: string
  locallyDeleted?: boolean
}

// Insurance Policy Entity
export interface InsurancePolicy {
  id: string
  type: InsuranceType
  provider: string
  policyNumber: string
  startDate: string
  endDate: string
  premium: number
  coverage: PolicyCoverage
  documents: string[]  // Document IDs (normalized)
  reminders: string[]  // Reminder IDs (normalized)
  syncStatus: SyncStatus
  lastModified: string
  locallyDeleted?: boolean
}

// Denormalized Policy (with full nested data)
export interface InsurancePolicyWithDetails extends Omit<InsurancePolicy, 'documents' | 'reminders'> {
  documents: Document[]
  reminders: Reminder[]
}

// Mock Data Structure
export interface MockData {
  policies: InsurancePolicy[]
  documents: Document[]
  reminders: Reminder[]
}

// DTOs for Create/Update operations
export interface CreatePolicyDTO {
  type: InsuranceType
  provider: string
  policyNumber: string
  startDate: string
  endDate: string
  premium: number
  coverage: PolicyCoverage
}

export interface UpdatePolicyDTO extends Partial<CreatePolicyDTO> {
  id: string
}

export interface CreateDocumentDTO {
  policyId: string
  name: string
  type: DocumentType
  uri: string
  mimeType: string
  size: number
}

export interface CreateReminderDTO {
  policyId: string
  title: string
  type: ReminderType
  date: string
  time?: string // Optional time in HH:MM format (24-hour)
  note?: string
  isEnabled?: boolean
}

export interface UpdateReminderDTO extends Partial<CreateReminderDTO> {
  id: string
}

// Utility Types
export type PolicyStatus = 'active' | 'expiring_soon' | 'expired'

export interface PolicyFilter {
  type?: InsuranceType | 'all'
  status?: PolicyStatus | 'all'
  searchQuery?: string
}

export type SortField = 'endDate' | 'provider' | 'type' | 'premium'
export type SortOrder = 'asc' | 'desc'

export interface PolicySort {
  field: SortField
  order: SortOrder
}
