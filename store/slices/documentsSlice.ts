import { CreateDocumentDTO, Document } from '@/types'
import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit'
import { PURGE } from 'redux-persist'
import type { RootState } from '../index'
import { syncManager } from '@/helpers/sync/SyncManager'

interface DocumentsState {
  byId: Record<string, Document>
  allIds: string[]
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
  error: string | null
}

// Initialize state from mock data
const initialDocuments = [] as Document[]
const initialState: DocumentsState = {
  byId: initialDocuments.reduce((acc, doc) => {
    acc[doc.id] = doc
    return acc
  }, {} as Record<string, Document>),
  allIds: initialDocuments.map(d => d.id),
  status: 'idle',
  error: null,
}

// Async thunks
export const loadDocuments = createAsyncThunk(
  'documents/load',
  async (_, { rejectWithValue }) => {
    try {
      // Documents are loaded from Redux persist
      return [] as Document[]
    } catch (error) {
      console.error('Failed to load documents:', error)
      return rejectWithValue('Failed to load documents')
    }
  }
)

export const createDocument = createAsyncThunk(
  'documents/create',
  async (documentData: CreateDocumentDTO, { rejectWithValue }) => {
    try {
      const now = new Date().toISOString()
      const newDocument: Document = {
        ...documentData,
        id: `doc_${Date.now()}`,
        uploadedAt: now,
        syncStatus: 'pending',
        lastModified: now,
      }

      return newDocument
    } catch (error) {
      console.error('Failed to create document:', error)
      return rejectWithValue('Failed to create document')
    }
  }
)

export const updateDocument = createAsyncThunk(
  'documents/update',
  async (documentData: Partial<Document> & { id: string }, { getState, rejectWithValue }) => {
    try {
      const state = getState() as RootState
      const existingDocument = state.documents.byId[documentData.id]

      if (!existingDocument) {
        return rejectWithValue('Document not found')
      }

      const updatedDocument: Document = {
        ...existingDocument,
        ...documentData,
        syncStatus: 'pending',
        lastModified: new Date().toISOString(),
      }

      return updatedDocument
    } catch (error) {
      console.error('Failed to update document:', error)
      return rejectWithValue('Failed to update document')
    }
  }
)

export const deleteDocument = createAsyncThunk(
  'documents/delete',
  async (documentId: string, { getState, rejectWithValue }) => {
    try {
      const state = getState() as RootState
      const existingDocument = state.documents.byId[documentId]

      if (!existingDocument) {
        return rejectWithValue('Document not found')
      }

      // Mark as locally deleted instead of removing immediately
      const deletedDocument: Document = {
        ...existingDocument,
        locallyDeleted: true,
        syncStatus: 'pending',
        lastModified: new Date().toISOString(),
      }

      return deletedDocument
    } catch (error) {
      console.error('Failed to delete document:', error)
      return rejectWithValue('Failed to delete document')
    }
  }
)

const documentsSlice = createSlice({
  name: 'documents',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
      state.status = 'idle'
    },
    setBulkDocuments: (state, action) => {
      state.byId = {}
      state.allIds = []
      action.payload.forEach((document: Document) => {
        state.byId[document.id] = document
        state.allIds.push(document.id)
      })
      state.status = 'succeeded'
    },
    markDocumentSynced: (state, action) => {
      const documentId = action.payload
      if (state.byId[documentId]) {
        state.byId[documentId].syncStatus = 'synced'
      }
    },
    markDocumentSyncError: (state, action) => {
      const documentId = action.payload
      if (state.byId[documentId]) {
        state.byId[documentId].syncStatus = 'error'
      }
    },
    removeDocumentAfterSync: (state, action) => {
      const documentId = action.payload
      delete state.byId[documentId]
      state.allIds = state.allIds.filter(id => id !== documentId)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(PURGE, () => {
        return initialState
      })
      // Load documents
      .addCase(loadDocuments.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(loadDocuments.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.byId = {}
        state.allIds = []
        action.payload.forEach(doc => {
          state.byId[doc.id] = doc
          state.allIds.push(doc.id)
        })
      })
      .addCase(loadDocuments.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload as string
      })
      // Create document
      .addCase(createDocument.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(createDocument.fulfilled, (state, action) => {
        state.status = 'succeeded'
        const doc = action.payload
        state.byId[doc.id] = doc
        state.allIds.push(doc.id)
        // Trigger sync automatically
        syncManager.markForSync()
      })
      .addCase(createDocument.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload as string
      })
      // Update document
      .addCase(updateDocument.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(updateDocument.fulfilled, (state, action) => {
        state.status = 'succeeded'
        const doc = action.payload
        state.byId[doc.id] = doc
        // Trigger sync automatically
        syncManager.markForSync()
      })
      .addCase(updateDocument.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload as string
      })
      // Delete document (soft delete)
      .addCase(deleteDocument.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(deleteDocument.fulfilled, (state, action) => {
        state.status = 'succeeded'
        const doc = action.payload
        state.byId[doc.id] = doc
        // Trigger sync automatically
        syncManager.markForSync()
      })
      .addCase(deleteDocument.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload as string
      })
  },
})

export const { clearError, setBulkDocuments, markDocumentSynced, markDocumentSyncError, removeDocumentAfterSync } = documentsSlice.actions

// Selectors
const selectDocumentsState = (state: RootState) => state.documents

export const selectDocumentsById = createSelector(
  [selectDocumentsState],
  (documents) => documents.byId
)

export const selectAllDocumentIds = createSelector(
  [selectDocumentsState],
  (documents) => documents.allIds
)

export const selectAllDocuments = createSelector(
  [selectDocumentsById, selectAllDocumentIds],
  (byId, allIds) => allIds.map(id => byId[id]).filter(d => !d.locallyDeleted)
)

export const selectPendingSyncDocuments = createSelector(
  [selectDocumentsById, selectAllDocumentIds],
  (byId, allIds) => allIds.map(id => byId[id]).filter(d => d.syncStatus === 'pending')
)

export const selectDocumentById = createSelector(
  [selectDocumentsById, (_: RootState, documentId: string) => documentId],
  (byId, documentId) => byId[documentId]
)

export const selectDocumentsByPolicyId = createSelector(
  [selectAllDocuments, (_: RootState, policyId: string) => policyId],
  (documents, policyId) => documents.filter(d => d.policyId === policyId)
)

export const selectDocumentsStatus = createSelector(
  [selectDocumentsState],
  (documents) => documents.status
)

export const selectDocumentsError = createSelector(
  [selectDocumentsState],
  (documents) => documents.error
)

export default documentsSlice.reducer
