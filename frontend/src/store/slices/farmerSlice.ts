import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../store';

/**
 * Dashboard metrics interface
 */
export interface DashboardMetrics {
  total_orders: number;
  total_revenue: number;
  average_order_value: number;
  pending_orders: number;
}

/**
 * Farmer profile interface
 */
export interface FarmerProfile {
  id: string;
  farmer_id: string;
  name: string;
  email: string;
  phone?: string;
  location?: string;
  farm_name?: string;
  bio?: string;
  profile_image_url?: string;
  created_at?: string;
  updated_at?: string;
}

/**
 * Farmer slice state interface
 */
export interface FarmerState {
  profile: FarmerProfile | null;
  metrics: DashboardMetrics | null;
  loading: boolean;
  error: string | null;
}

/**
 * Initial state for farmer slice
 */
const initialState: FarmerState = {
  profile: null,
  metrics: null,
  loading: false,
  error: null,
};

/**
 * Farmer slice containing profile data, dashboard metrics, and loading/error states
 */
const farmerSlice = createSlice({
  name: 'farmer',
  initialState,
  reducers: {
    /**
     * Set the farmer profile data
     */
    setProfile: (state, action: PayloadAction<FarmerProfile>) => {
      state.profile = action.payload;
      state.error = null;
    },

    /**
     * Set the dashboard metrics data
     */
    setMetrics: (state, action: PayloadAction<DashboardMetrics>) => {
      state.metrics = action.payload;
      state.error = null;
    },

    /**
     * Set loading state
     */
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },

    /**
     * Set error state
     */
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
      state.loading = false;
    },

    /**
     * Clear all farmer state (for logout)
     */
    clearFarmer: (state) => {
      state.profile = null;
      state.metrics = null;
      state.loading = false;
      state.error = null;
    },
  },
});

export const { setProfile, setMetrics, setLoading, setError, clearFarmer } =
  farmerSlice.actions;

/**
 * Selector: Get the entire farmer state
 */
export const selectFarmerState = (state: RootState) => state.farmer;

/**
 * Selector: Get farmer profile data
 */
export const selectProfile = (state: RootState) => state.farmer.profile;

/**
 * Selector: Get dashboard metrics
 */
export const selectMetrics = (state: RootState) => state.farmer.metrics;

/**
 * Selector: Get loading state
 */
export const selectLoading = (state: RootState) => state.farmer.loading;

/**
 * Selector: Get error state
 */
export const selectError = (state: RootState) => state.farmer.error;

export default farmerSlice.reducer;
