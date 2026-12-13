/**
 * Redux Store - Central export point for all Redux-related modules
 */

export { store, type RootState, type AppDispatch } from './store';
export { useAppDispatch, useAppSelector } from './hooks';

// Farmer slice exports
export {
  setProfile,
  setMetrics,
  setLoading as setFarmerLoading,
  setError as setFarmerError,
  clearFarmer,
  selectFarmerState,
  selectProfile,
  selectMetrics,
  selectLoading as selectFarmerLoading,
  selectError as selectFarmerError,
  type FarmerState,
  type FarmerProfile,
  type DashboardMetrics,
} from './slices/farmerSlice';

// Products slice exports
export {
  setProducts,
  addProduct,
  updateProduct,
  removeProduct,
  setCurrentProduct,
  setLoading as setProductsLoading,
  setError as setProductsError,
  clearProducts,
  selectProductsState,
  selectProducts,
  selectCurrentProduct,
  selectProductCount,
  selectLoading as selectProductsLoading,
  selectError as selectProductsError,
  selectProductById,
  type ProductsState,
} from './slices/productsSlice';

// Filters slice exports
export {
  setFilter,
  setLocation,
  setCategory,
  setSort,
  setSearch,
  clearFilter,
  resetFilters,
  selectFiltersState,
  selectFilters,
  selectLocation,
  selectCategory,
  selectSort,
  selectSearch,
  selectHasActiveFilters,
  type FiltersState,
} from './slices/filtersSlice';
