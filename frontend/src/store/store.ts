import { configureStore } from '@reduxjs/toolkit';
import farmerReducer from './slices/farmerSlice';
import productsReducer from './slices/productsSlice';
import filtersReducer from './slices/filtersSlice';

/**
 * Configure and create the Redux store
 */
export const store = configureStore({
  reducer: {
    farmer: farmerReducer,
    products: productsReducer,
    filters: filtersReducer,
  },
});

/**
 * Infer the `RootState` type from the store itself
 */
export type RootState = ReturnType<typeof store.getState>;

/**
 * Inferred type for dispatch
 */
export type AppDispatch = typeof store.dispatch;

export default store;
