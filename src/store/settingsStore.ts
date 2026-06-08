import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Theme = 'dark' | 'light';
type Language = 'fr' | 'en';

interface SettingsState {
  theme: Theme;
  language: Language;
  fontSize: number;
  executionSpeed: number;
  autoCompil: boolean;
  code: string;
  output: string[];
}

interface SettingsActions {
  setTheme: (theme: Theme) => void;
  setLanguage: (language: Language) => void;
  setAutoCompil: (autoCompil: boolean) => void;
  setCode: (code: string) => void;
  setOutput: (output: string[]) => void;
}

type SettingsStore = SettingsState & SettingsActions;

const store = create<SettingsStore>()(
  persist(
    (set) => ({
      theme: 'dark',
      language: 'fr',
      fontSize: 15,
      executionSpeed: 1000,
      autoCompil: true,
      code: '',
      output: [],
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      setAutoCompil: (autoCompil) => set({ autoCompil }),
      setCode: (code) => set({ code }),
      setOutput: (output) => set({ output })
    }),
    { name: 'algovisual_settings' }
  )
);

export const useSettingsStore = store;