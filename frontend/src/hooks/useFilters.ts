import { useState, useCallback, useEffect } from 'react';

/**
 * Filter state interface
 */
export interface Filters {
  location?: string;
  category?: string;
  sort?: string;
  search?: string;
  priceRange?: {
    min: number;
    max: number;
  };
}

/**
 * useFilters hook return type
 */
export interface UseFiltersReturn {
  filters: Filters;
  updateFilter: (key: keyof Filters, value: any) => void;
  clearFilter: (key: keyof Filters) => void;
  resetFilters: () => void;
  setFilters: (newFilters: Filters) => void;
}

/**
 * Storage key for sessionStorage
 */
const FILTERS_STORAGE_KEY = 'farmershop_filters';

/**
 * Default empty filters
 */
const DEFAULT_FILTERS: Filters = {
  location: '',
  category: '',
  sort: '',
  search: '',
  priceRange: {
    min: 0,
    max: 10000,
  },
};

/**
 * Custom hook for managing filter state with sessionStorage persistence
 *
 * This hook provides:
 * - Persistent filter state using sessionStorage
 * - Automatic restoration of filters on component mount
 * - Methods to update, clear, and reset individual or all filters
 * - Graceful error handling for sessionStorage operations
 *
 * @param {Filters} initialFilters - Initial filter values (optional, defaults to DEFAULT_FILTERS)
 *
 * @returns {UseFiltersReturn} Filter state and control methods:
 *   - filters: Current filter state
 *   - updateFilter: Update a specific filter
 *   - clearFilter: Clear a specific filter to its default value
 *   - resetFilters: Reset all filters to defaults
 *   - setFilters: Set all filters at once
 *
 * @example
 * ```tsx
 * const {
 *   filters,
 *   updateFilter,
 *   clearFilter,
 *   resetFilters,
 *   setFilters
 * } = useFilters();
 *
 * // Update a single filter
 * const handleLocationChange = (location: string) => {
 *   updateFilter('location', location);
 * };
 *
 * // Clear a filter
 * const handleClearCategory = () => {
 *   clearFilter('category');
 * };
 *
 * // Reset all filters
 * const handleResetAll = () => {
 *   resetFilters();
 * };
 *
 * // Set multiple filters at once
 * const handleApplyFilters = () => {
 *   setFilters({
 *     location: 'New York',
 *     category: 'vegetables',
 *     priceRange: { min: 10, max: 50 }
 *   });
 * };
 *
 * return (
 *   <div>
 *     <input
 *       value={filters.search || ''}
 *       onChange={(e) => updateFilter('search', e.target.value)}
 *       placeholder="Search..."
 *     />
 *     <select
 *       value={filters.location || ''}
 *       onChange={(e) => updateFilter('location', e.target.value)}
 *     >
 *       <option value="">All Locations</option>
 *       <option value="New York">New York</option>
 *       <option value="California">California</option>
 *     </select>
 *     <button onClick={handleResetAll}>Reset Filters</button>
 *   </div>
 * );
 * ```
 */
export function useFilters(initialFilters: Filters = DEFAULT_FILTERS): UseFiltersReturn {
  const [filters, setFiltersState] = useState<Filters>(initialFilters);

  /**
   * Initialize filters from sessionStorage on component mount
   */
  useEffect(() => {
    try {
      const storedFilters = sessionStorage.getItem(FILTERS_STORAGE_KEY);
      if (storedFilters) {
        const parsedFilters = JSON.parse(storedFilters) as Filters;
        // Merge stored filters with defaults to handle missing properties
        setFiltersState({
          ...DEFAULT_FILTERS,
          ...parsedFilters,
        });
      }
    } catch (error) {
      // Gracefully handle sessionStorage errors (e.g., private browsing mode)
      console.warn('Failed to restore filters from sessionStorage:', error);
      // Silently continue with default filters
    }
  }, []);

  /**
   * Persist filters to sessionStorage whenever they change
   */
  const persistFilters = useCallback((updatedFilters: Filters) => {
    try {
      sessionStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(updatedFilters));
    } catch (error) {
      // Gracefully handle sessionStorage errors
      console.warn('Failed to persist filters to sessionStorage:', error);
      // State is still updated even if persistence fails
    }
  }, []);

  /**
   * Update a specific filter and persist to sessionStorage
   *
   * @param key - The filter key to update
   * @param value - The new value for the filter
   */
  const updateFilter = useCallback(
    (key: keyof Filters, value: any) => {
      setFiltersState((prevFilters) => {
        const updatedFilters = {
          ...prevFilters,
          [key]: value,
        };
        persistFilters(updatedFilters);
        return updatedFilters;
      });
    },
    [persistFilters]
  );

  /**
   * Clear a specific filter to its default value
   *
   * @param key - The filter key to clear
   */
  const clearFilter = useCallback(
    (key: keyof Filters) => {
      setFiltersState((prevFilters) => {
        const updatedFilters = {
          ...prevFilters,
          [key]: DEFAULT_FILTERS[key],
        };
        persistFilters(updatedFilters);
        return updatedFilters;
      });
    },
    [persistFilters]
  );

  /**
   * Reset all filters to their default values
   */
  const resetFilters = useCallback(() => {
    setFiltersState(DEFAULT_FILTERS);
    persistFilters(DEFAULT_FILTERS);
  }, [persistFilters]);

  /**
   * Set all filters at once and persist to sessionStorage
   *
   * @param newFilters - New filter values to set
   */
  const setFilters = useCallback(
    (newFilters: Filters) => {
      const mergedFilters = {
        ...DEFAULT_FILTERS,
        ...newFilters,
      };
      setFiltersState(mergedFilters);
      persistFilters(mergedFilters);
    },
    [persistFilters]
  );

  return {
    filters,
    updateFilter,
    clearFilter,
    resetFilters,
    setFilters,
  };
}
