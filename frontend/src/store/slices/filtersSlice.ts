import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../store';

/**
 * Filter state interface containing location, category, sort, and search filters
 */
export interface FiltersState {
  location: string | null;
  category: string | null;
  sort: 'price-asc' | 'price-desc' | 'name-asc' | 'name-desc' | 'newest' | null;
  search: string | null;
}

/**
 * Initial state for filters slice
 */
const initialState: FiltersState = {
  location: null,
  category: null,
  sort: null,
  search: null,
};

/**
 * Filters slice containing location, category, sort, and search filters
 */
const filtersSlice = createSlice({
  name: 'filters',
  initialState,
  reducers: {
    /**
     * Set a specific filter value
     * @param payload - Object with filter name and value
     */
    setFilter: (
      state,
      action: PayloadAction<{
        filterName: keyof FiltersState;
        value: string | null;
      }>
    ) => {
      const { filterName, value } = action.payload;
      state[filterName] = value as never;
    },

    /**
     * Set location filter
     */
    setLocation: (state, action: PayloadAction<string | null>) => {
      state.location = action.payload;
    },

    /**
     * Set category filter
     */
    setCategory: (state, action: PayloadAction<string | null>) => {
      state.category = action.payload;
    },

    /**
     * Set sort filter
     */
    setSort: (
      state,
      action: PayloadAction<
        'price-asc' | 'price-desc' | 'name-asc' | 'name-desc' | 'newest' | null
      >
    ) => {
      state.sort = action.payload;
    },

    /**
     * Set search filter
     */
    setSearch: (state, action: PayloadAction<string | null>) => {
      state.search = action.payload;
    },

    /**
     * Clear a specific filter
     */
    clearFilter: (state, action: PayloadAction<keyof FiltersState>) => {
      state[action.payload] = null;
    },

    /**
     * Clear all filters and reset to initial state
     */
    resetFilters: () => initialState,
  },
});

export const {
  setFilter,
  setLocation,
  setCategory,
  setSort,
  setSearch,
  clearFilter,
  resetFilters,
} = filtersSlice.actions;

/**
 * Selector: Get the entire filters state
 */
export const selectFiltersState = (state: RootState) => state.filters;

/**
 * Selector: Get all filters as an object
 */
export const selectFilters = (state: RootState) => ({
  location: state.filters.location,
  category: state.filters.category,
  sort: state.filters.sort,
  search: state.filters.search,
});

/**
 * Selector: Get location filter
 */
export const selectLocation = (state: RootState) => state.filters.location;

/**
 * Selector: Get category filter
 */
export const selectCategory = (state: RootState) => state.filters.category;

/**
 * Selector: Get sort filter
 */
export const selectSort = (state: RootState) => state.filters.sort;

/**
 * Selector: Get search filter
 */
export const selectSearch = (state: RootState) => state.filters.search;

/**
 * Selector: Check if any filters are active
 */
export const selectHasActiveFilters = (state: RootState) => {
  const { location, category, sort, search } = state.filters;
  return location !== null || category !== null || sort !== null || search !== null;
};

export default filtersSlice.reducer;
