import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { Product } from '../../types/product';

/**
 * Products slice state interface
 */
export interface ProductsState {
  products: Product[];
  currentProduct: Product | null;
  loading: boolean;
  error: string | null;
}

/**
 * Initial state for products slice
 */
const initialState: ProductsState = {
  products: [],
  currentProduct: null,
  loading: false,
  error: null,
};

/**
 * Products slice containing product list, current product, and loading/error states
 */
const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    /**
     * Set the entire products list
     */
    setProducts: (state, action: PayloadAction<Product[]>) => {
      state.products = action.payload;
      state.error = null;
    },

    /**
     * Add a single product to the list
     */
    addProduct: (state, action: PayloadAction<Product>) => {
      state.products.push(action.payload);
      state.error = null;
    },

    /**
     * Update an existing product in the list
     */
    updateProduct: (state, action: PayloadAction<Product>) => {
      const index = state.products.findIndex((p) => p.id === action.payload.id);
      if (index !== -1) {
        state.products[index] = action.payload;
      }
      state.error = null;
    },

    /**
     * Remove a product from the list
     */
    removeProduct: (state, action: PayloadAction<string>) => {
      state.products = state.products.filter((p) => p.id !== action.payload);
      if (state.currentProduct?.id === action.payload) {
        state.currentProduct = null;
      }
      state.error = null;
    },

    /**
     * Set the currently selected product
     */
    setCurrentProduct: (state, action: PayloadAction<Product | null>) => {
      state.currentProduct = action.payload;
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
     * Clear all products state
     */
    clearProducts: (state) => {
      state.products = [];
      state.currentProduct = null;
      state.loading = false;
      state.error = null;
    },
  },
});

export const {
  setProducts,
  addProduct,
  updateProduct,
  removeProduct,
  setCurrentProduct,
  setLoading,
  setError,
  clearProducts,
} = productsSlice.actions;

/**
 * Selector: Get the entire products state
 */
export const selectProductsState = (state: RootState) => state.products;

/**
 * Selector: Get all products
 */
export const selectProducts = (state: RootState) => state.products.products;

/**
 * Selector: Get the currently selected product
 */
export const selectCurrentProduct = (state: RootState) =>
  state.products.currentProduct;

/**
 * Selector: Get the product count
 */
export const selectProductCount = (state: RootState) =>
  state.products.products.length;

/**
 * Selector: Get loading state
 */
export const selectLoading = (state: RootState) => state.products.loading;

/**
 * Selector: Get error state
 */
export const selectError = (state: RootState) => state.products.error;

/**
 * Selector: Get product by ID
 */
export const selectProductById = (productId: string) => (state: RootState) =>
  state.products.products.find((p) => p.id === productId);

export default productsSlice.reducer;
