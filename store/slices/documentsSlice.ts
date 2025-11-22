import { CreateDocumentDTO, Document } from '@/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit';
import { PURGE } from 'redux-persist';
import type { RootState } from '../index';

// Import mock data for initial state
import mockData from '@/data/data.json';

interface DocumentsState {
  byId: Record<string, Document>;
  allIds: string[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

// Initialize state from mock data
const initialDocuments = [] as Document[];
const initialState: DocumentsState = {
  byId: initialDocuments.reduce((acc, doc) => {
    acc[doc.id] = doc;
    return acc;
  }, {} as Record<string, Document>),
  allIds: initialDocuments.map(d => d.id),
  status: 'idle',
  error: null,
};

// Async thunks
export const loadDocuments = createAsyncThunk(
  'documents/load',
  async (_, { rejectWithValue }) => {
    try {
      // Try to load from AsyncStorage first
      const storedDocuments = await AsyncStorage.getItem('documents');
      if (storedDocuments) {
        return JSON.parse(storedDocuments) as Document[];
      }
      
      // Fall back to mock data if nothing in storage
      return mockData.documents as Document[];
    } catch (error) {
      console.error('Failed to load documents:', error);
      return rejectWithValue('Failed to load documents');
    }
  }
);

export const createDocument = createAsyncThunk(
  'documents/create',
  async (documentData: CreateDocumentDTO, { rejectWithValue }) => {
    try {
      const newDocument: Document = {
        ...documentData,
        id: `doc_${Date.now()}`,
        uploadedAt: new Date().toISOString(),
      };
      
      // Save to AsyncStorage
      const existingDocuments = await AsyncStorage.getItem('documents');
      const documents = existingDocuments ? JSON.parse(existingDocuments) : [];
      documents.push(newDocument);
      await AsyncStorage.setItem('documents', JSON.stringify(documents));
      
      return newDocument;
    } catch (error) {
      console.error('Failed to create document:', error);
      return rejectWithValue('Failed to create document');
    }
  }
);

export const updateDocument = createAsyncThunk(
  'documents/update',
  async (documentData: Partial<Document> & { id: string }, { getState, rejectWithValue }) => {
    try {
      const state = getState() as RootState;
      const existingDocument = state.documents.byId[documentData.id];

      if (!existingDocument) {
        return rejectWithValue('Document not found');
      }

      const updatedDocument: Document = {
        ...existingDocument,
        ...documentData,
      };

      // Save to AsyncStorage
      const existingDocuments = await AsyncStorage.getItem('documents');
      if (existingDocuments) {
        const documents: Document[] = JSON.parse(existingDocuments);
        const index = documents.findIndex(doc => doc.id === documentData.id);
        if (index !== -1) {
          documents[index] = updatedDocument;
          await AsyncStorage.setItem('documents', JSON.stringify(documents));
        }
      }

      return updatedDocument;
    } catch (error) {
      console.error('Failed to update document:', error);
      return rejectWithValue('Failed to update document');
    }
  }
);

export const deleteDocument = createAsyncThunk(
  'documents/delete',
  async (documentId: string, { rejectWithValue }) => {
    try {
      // Delete from AsyncStorage
      const existingDocuments = await AsyncStorage.getItem('documents');
      if (existingDocuments) {
        const documents: Document[] = JSON.parse(existingDocuments);
        const filtered = documents.filter(doc => doc.id !== documentId);
        await AsyncStorage.setItem('documents', JSON.stringify(filtered));
      }
      return documentId;
    } catch (error) {
      console.error('Failed to delete document:', error);
      return rejectWithValue('Failed to delete document');
    }
  }
);

const documentsSlice = createSlice({
  name: 'documents',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(PURGE, () => {
        return initialState;
      })
      // Load documents
      .addCase(loadDocuments.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadDocuments.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.byId = {};
        state.allIds = [];
        action.payload.forEach(doc => {
          state.byId[doc.id] = doc;
          state.allIds.push(doc.id);
        });
      })
      .addCase(loadDocuments.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      })
      // Create document
      .addCase(createDocument.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(createDocument.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const doc = action.payload;
        state.byId[doc.id] = doc;
        state.allIds.push(doc.id);
      })
      .addCase(createDocument.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      })
      // Update document
      .addCase(updateDocument.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(updateDocument.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const doc = action.payload;
        state.byId[doc.id] = doc;
      })
      .addCase(updateDocument.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      })
      // Delete document
      .addCase(deleteDocument.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(deleteDocument.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const docId = action.payload;
        delete state.byId[docId];
        state.allIds = state.allIds.filter(id => id !== docId);
      })
      .addCase(deleteDocument.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      });
  },
});

export const { clearError } = documentsSlice.actions;

// Selectors
const selectDocumentsState = (state: RootState) => state.documents;

export const selectDocumentsById = createSelector(
  [selectDocumentsState],
  (documents) => documents.byId
);

export const selectAllDocumentIds = createSelector(
  [selectDocumentsState],
  (documents) => documents.allIds
);

export const selectAllDocuments = createSelector(
  [selectDocumentsById, selectAllDocumentIds],
  (byId, allIds) => allIds.map(id => byId[id])
);

export const selectDocumentById = createSelector(
  [selectDocumentsById, (_: RootState, documentId: string) => documentId],
  (byId, documentId) => byId[documentId]
);

export const selectDocumentsByPolicyId = createSelector(
  [selectAllDocuments, (_: RootState, policyId: string) => policyId],
  (documents, policyId) => documents.filter(d => d.policyId === policyId)
);

export const selectDocumentsStatus = createSelector(
  [selectDocumentsState],
  (documents) => documents.status
);

export const selectDocumentsError = createSelector(
  [selectDocumentsState],
  (documents) => documents.error
);

export default documentsSlice.reducer;
