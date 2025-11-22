import { CreatePolicyDTO, InsurancePolicy, InsuranceType, UpdatePolicyDTO } from '@/types';
import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit';
import { PURGE } from 'redux-persist';
import type { RootState } from '../index';

// Import mock data for initial state
import mockData from '@/data/data.json';

interface PoliciesState {
  byId: Record<string, InsurancePolicy>;
  allIds: string[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

// Initialize state from mock data
const initialPolicies = [] as InsurancePolicy[];
const initialState: PoliciesState = {
  byId: initialPolicies.reduce((acc, policy) => {
    acc[policy.id] = policy;
    return acc;
  }, {} as Record<string, InsurancePolicy>),
  allIds: initialPolicies.map(p => p.id),
  status: 'idle',
  error: null,
};

// Async thunks
export const loadPolicies = createAsyncThunk(
  'policies/load',
  async (_, { rejectWithValue }) => {
    try {
      // TODO: Replace with AsyncStorage or API call
      return mockData.policies as InsurancePolicy[];
    } catch (error) {
      return rejectWithValue('Failed to load policies');
    }
  }
);

export const createPolicy = createAsyncThunk(
  'policies/create',
  async (policyData: CreatePolicyDTO, { rejectWithValue }) => {
    try {
      const newPolicy: InsurancePolicy = {
        ...policyData,
        id: `pol_${Date.now()}`,
        documents: [],
        reminders: [],
      };
      // TODO: Save to AsyncStorage
      return newPolicy;
    } catch (error) {
      return rejectWithValue('Failed to create policy');
    }
  }
);

export const updatePolicy = createAsyncThunk(
  'policies/update',
  async (policyData: UpdatePolicyDTO, { getState, rejectWithValue }) => {
    try {
      const state = getState() as RootState;
      const existingPolicy = state.policies.byId[policyData.id];

      if (!existingPolicy) {
        return rejectWithValue('Policy not found');
      }

      const updatedPolicy: InsurancePolicy = {
        ...existingPolicy,
        ...policyData,
      };
      // TODO: Save to AsyncStorage
      return updatedPolicy;
    } catch (error) {
      return rejectWithValue('Failed to update policy');
    }
  }
);

export const deletePolicy = createAsyncThunk(
  'policies/delete',
  async (policyId: string, { rejectWithValue }) => {
    try {
      // TODO: Delete from AsyncStorage
      return policyId;
    } catch (error) {
      return rejectWithValue('Failed to delete policy');
    }
  }
);

const policiesSlice = createSlice({
  name: 'policies',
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
      // Load policies
      .addCase(loadPolicies.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadPolicies.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.byId = {};
        state.allIds = [];
        action.payload.forEach(policy => {
          state.byId[policy.id] = policy;
          state.allIds.push(policy.id);
        });
      })
      .addCase(loadPolicies.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      })
      // Create policy
      .addCase(createPolicy.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(createPolicy.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const policy = action.payload;
        state.byId[policy.id] = policy;
        state.allIds.push(policy.id);
      })
      .addCase(createPolicy.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      })
      // Update policy
      .addCase(updatePolicy.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(updatePolicy.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const policy = action.payload;
        state.byId[policy.id] = policy;
      })
      .addCase(updatePolicy.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      })
      // Delete policy
      .addCase(deletePolicy.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(deletePolicy.fulfilled, (state, action) => {
        state.status = 'succeeded';
        const policyId = action.payload;
        delete state.byId[policyId];
        state.allIds = state.allIds.filter(id => id !== policyId);
      })
      .addCase(deletePolicy.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      });
  },
});

export const { clearError } = policiesSlice.actions;

// Selectors
const selectPoliciesState = (state: RootState) => state.policies;

export const selectPoliciesById = createSelector(
  [selectPoliciesState],
  (policies) => policies.byId
);

export const selectAllPolicyIds = createSelector(
  [selectPoliciesState],
  (policies) => policies.allIds
);

export const selectAllPolicies = createSelector(
  [selectPoliciesById, selectAllPolicyIds],
  (byId, allIds) => allIds.map(id => byId[id])
);

export const selectPolicyById = createSelector(
  [selectPoliciesById, (_: RootState, policyId: string) => policyId],
  (byId, policyId) => byId[policyId]
);

export const selectPoliciesStatus = createSelector(
  [selectPoliciesState],
  (policies) => policies.status
);

export const selectPoliciesError = createSelector(
  [selectPoliciesState],
  (policies) => policies.error
);

export const selectPoliciesByType = createSelector(
  [selectAllPolicies, (_: RootState, type: InsuranceType | 'all') => type],
  (policies, type) => {
    if (type === 'all') return policies;
    return policies.filter(p => p.type === type);
  }
);

export const selectUpcomingRenewals = createSelector(
  [selectAllPolicies],
  (policies) => {
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    return policies
      .filter(p => new Date(p.endDate) <= thirtyDaysFromNow)
      .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime());
  }
);

export const selectTotalPremium = createSelector(
  [selectAllPolicies],
  (policies) => policies.reduce((sum, p) => sum + p.premium, 0)
);

export default policiesSlice.reducer;
