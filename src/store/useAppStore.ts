import { create } from 'zustand';
import type { AppState, StallItem, Product, DiscountRule, Scene, SimulationResult, ActiveTab } from '@/types';
import { defaultProducts } from '@/data/products';
import { defaultDiscountRules, defaultStallItems } from '@/data/materials';
import { scenes } from '@/data/scenes';
import { loadCustomScenes, saveCustomScenes } from '@/services/CustomScenesService';

const STORAGE_KEY = 'stall-simulator-state';

function findSceneById(allScenes: Scene[], id: string | undefined): Scene | null {
  if (!id) return null;
  return allScenes.find((s) => s.id === id) || null;
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const customScenes = loadCustomScenes();
    const allScenes = [...scenes, ...customScenes];
    if (!raw) {
      return {
        customScenes,
        selectedScene: allScenes[0] || null,
      };
    }
    const data = JSON.parse(raw);
    const state = data.state || data;
    const scene = findSceneById(allScenes, state.selectedSceneId) || allScenes[0] || null;
    return {
      stallItems: state.stallItems || defaultStallItems,
      products: state.products || defaultProducts,
      discountRules: state.discountRules || defaultDiscountRules,
      selectedScene: scene,
      customScenes,
      simulationHours: state.simulationHours ?? 4,
    };
  } catch (e) {
    console.error('Failed to load persisted state', e);
    return null;
  }
}

const persisted = loadPersistedState();

let saveTimeout: number | null = null;

function debouncedSave(state: AppState) {
  if (saveTimeout) {
    clearTimeout(saveTimeout);
  }
  saveTimeout = window.setTimeout(() => {
    const data = {
      stallItems: state.stallItems,
      products: state.products,
      discountRules: state.discountRules,
      selectedSceneId: state.selectedScene?.id,
      simulationHours: state.simulationHours,
    };
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        state: data,
        timestamp: Date.now(),
        version: 1,
      })
    );
  }, 100);
}

export const useAppStore = create<AppState>()((set, get) => ({
  activeTab: 'setup',
  stallItems: persisted?.stallItems || defaultStallItems,
  products: persisted?.products || defaultProducts,
  discountRules: persisted?.discountRules || defaultDiscountRules,
  selectedScene: persisted?.selectedScene || scenes[0],
  customScenes: persisted?.customScenes || [],
  simulationResults: [],
  isSimulating: false,
  simulationHours: persisted?.simulationHours ?? 4,
  selectedItemId: null,

  setActiveTab: (tab: ActiveTab) => set({ activeTab: tab }),
  setSelectedItemId: (id: string | null) => set({ selectedItemId: id }),

  addStallItem: (item: StallItem) =>
    set((state) => ({
      stallItems: [...state.stallItems, item],
      selectedItemId: item.id,
    })),

  updateStallItem: (id: string, updates: Partial<StallItem>) =>
    set((state) => ({
      stallItems: state.stallItems.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      ),
    })),

  removeStallItem: (id: string) =>
    set((state) => ({
      stallItems: state.stallItems.filter((item) => item.id !== id),
      selectedItemId: state.selectedItemId === id ? null : state.selectedItemId,
    })),

  clearStallItems: () => set({ stallItems: [], selectedItemId: null }),

  updateProduct: (id: string, updates: Partial<Product>) =>
    set((state) => ({
      products: state.products.map((p) =>
        p.id === id ? { ...p, ...updates } : p
      ),
    })),

  addDiscountRule: (rule: DiscountRule) =>
    set((state) => ({
      discountRules: [...state.discountRules, rule],
    })),

  updateDiscountRule: (id: string, updates: Partial<DiscountRule>) =>
    set((state) => ({
      discountRules: state.discountRules.map((r) =>
        r.id === id ? { ...r, ...updates } : r
      ),
    })),

  removeDiscountRule: (id: string) =>
    set((state) => ({
      discountRules: state.discountRules.filter((r) => r.id !== id),
    })),

  setSelectedScene: (scene: Scene | null) => set({ selectedScene: scene }),

  setSimulationHours: (hours: number) => set({ simulationHours: hours }),

  setSimulating: (val: boolean) => set({ isSimulating: val }),

  addSimulationResult: (result: SimulationResult) =>
    set((state) => ({
      simulationResults: [...state.simulationResults, result],
    })),

  clearSimulationResults: () => set({ simulationResults: [] }),

  getAllScenes: () => {
    const state = get();
    return [...scenes, ...state.customScenes];
  },

  addCustomScene: (scene: Scene) => {
    const state = get();
    const newCustomScenes = [...state.customScenes, scene];
    saveCustomScenes(newCustomScenes);
    set({ customScenes: newCustomScenes });
  },

  updateCustomScene: (id: string, updates: Partial<Scene>) => {
    const state = get();
    const newCustomScenes = state.customScenes.map((s) =>
      s.id === id ? { ...s, ...updates } : s
    );
    saveCustomScenes(newCustomScenes);
    set({ customScenes: newCustomScenes });
    if (state.selectedScene?.id === id) {
      const updated = newCustomScenes.find((s) => s.id === id);
      if (updated) {
        set({ selectedScene: updated });
      }
    }
  },

  deleteCustomScene: (id: string) => {
    const state = get();
    const newCustomScenes = state.customScenes.filter((s) => s.id !== id);
    saveCustomScenes(newCustomScenes);
    const allScenes = [...scenes, ...newCustomScenes];
    const newSelected = state.selectedScene?.id === id
      ? allScenes[0] || null
      : state.selectedScene;
    set({ customScenes: newCustomScenes, selectedScene: newSelected });
  },

  resetAll: () => {
    localStorage.removeItem(STORAGE_KEY);
    if (saveTimeout) {
      clearTimeout(saveTimeout);
      saveTimeout = null;
    }
    set({
      stallItems: defaultStallItems,
      products: defaultProducts,
      discountRules: defaultDiscountRules,
      selectedScene: scenes[0],
      customScenes: [],
      simulationResults: [],
      isSimulating: false,
      simulationHours: 4,
      selectedItemId: null,
      activeTab: 'setup',
    });
  },

  saveToLocalStorage: () => {
    const state = get();
    const data = {
      stallItems: state.stallItems,
      products: state.products,
      discountRules: state.discountRules,
      selectedSceneId: state.selectedScene?.id,
      simulationHours: state.simulationHours,
    };
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        state: data,
        timestamp: Date.now(),
        version: 1,
      })
    );
  },

  loadFromLocalStorage: () => {
    const loaded = loadPersistedState();
    if (loaded) {
      set(loaded);
    }
  },
}));

useAppStore.subscribe((state) => {
  debouncedSave(state);
});

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    if (saveTimeout) {
      clearTimeout(saveTimeout);
    }
    const state = useAppStore.getState();
    const data = {
      stallItems: state.stallItems,
      products: state.products,
      discountRules: state.discountRules,
      selectedSceneId: state.selectedScene?.id,
      simulationHours: state.simulationHours,
    };
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        state: data,
        timestamp: Date.now(),
        version: 1,
      })
    );
  });
}
