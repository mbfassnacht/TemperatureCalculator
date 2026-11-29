const es = {
  'home.titleLead': 'Cálculo',
  'home.titleName': 'NUMÉRICO',
  'home.bar': 'Barra de Concreto',
  'home.cup': 'Taza de café',
  'bar.titleLead': 'Barra de',
  'bar.titleName': 'HORMIGÓN',
  'cup.titleLead': 'Taza de',
  'cup.titleName': 'CAFÉ',
  'panel.menu': 'Menú',
  'panel.home': 'Inicio',
  'panel.coordinate': 'VALOR DE {axis} ({min} a {max})',
  'panel.hint': 'o haz clic en el cuerpo',
  'panel.pointTemperature': 'Temperatura del Punto',
  'panel.pointGraph': 'Graficar Punto',
  'panel.maxGraph': 'Temperatura máxima',
  'panel.plane': 'PLANO',
  'panel.planeGraph': 'Temperatura del plano',
  'panel.parameters': 'PARÁMETROS',
  'panel.initialTemp': 'TEMP. INICIAL (ºC)',
  'panel.ambientTemp': 'TEMP. AMBIENTE (ºC)',
  'panel.diffusivity': 'DIFUSIVIDAD',
  'panel.finalTime': 'TIEMPO FINAL',
  'error.range': 'Valor fuera de rango para la simulación',
  'graph.point': 'Temperaturas del punto ({x}, {y}, {z})',
  'graph.max': 'Evolución de la temperatura máxima',
  'graph.plane': 'Temperatura del plano {axis} = {coordinate} en t = {time}',
  'graph.time': 'Tiempo',
  'graph.close': 'Cerrar',
  'time.play': 'Reproducir',
  'time.pause': 'Pausar',
  'time.slider': 'Tiempo',
  'language.switch': 'Switch to English',
};

type Key = keyof typeof es;

const en: Record<Key, string> = {
  'home.titleLead': 'Numerical',
  'home.titleName': 'ANALYSIS',
  'home.bar': 'Concrete bar',
  'home.cup': 'Coffee cup',
  'bar.titleLead': 'Concrete',
  'bar.titleName': 'BAR',
  'cup.titleLead': 'Coffee',
  'cup.titleName': 'CUP',
  'panel.menu': 'Menu',
  'panel.home': 'Home',
  'panel.coordinate': '{axis} VALUE ({min} to {max})',
  'panel.hint': 'or click on the body',
  'panel.pointTemperature': 'Point temperature',
  'panel.pointGraph': 'Plot point',
  'panel.maxGraph': 'Maximum temperature',
  'panel.plane': 'PLANE',
  'panel.planeGraph': 'Plane temperature',
  'panel.parameters': 'PARAMETERS',
  'panel.initialTemp': 'INITIAL TEMP. (ºC)',
  'panel.ambientTemp': 'AMBIENT TEMP. (ºC)',
  'panel.diffusivity': 'DIFFUSIVITY',
  'panel.finalTime': 'FINAL TIME',
  'error.range': 'Value out of range for the simulation',
  'graph.point': 'Temperature at point ({x}, {y}, {z})',
  'graph.max': 'Maximum temperature over time',
  'graph.plane': 'Temperature on plane {axis} = {coordinate} at t = {time}',
  'graph.time': 'Time',
  'graph.close': 'Close',
  'time.play': 'Play',
  'time.pause': 'Pause',
  'time.slider': 'Time',
  'language.switch': 'Cambiar a español',
};

export type Language = 'es' | 'en';
export type TranslationKey = Key;

const dictionaries: Record<Language, Record<Key, string>> = { es, en };
const STORAGE_KEY = 'language';

/** The saved choice, or else the browser's language. */
export function initialLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'es' || stored === 'en') return stored;
  } catch {
    // Storage can be unavailable (private mode, blocked cookies); fall through.
  }
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
}

export function saveLanguage(language: Language): void {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Not persisted; the choice still applies to this visit.
  }
}

/** Translated text for `key`, with `{name}` placeholders filled from `values`. */
export function translate(
  language: Language,
  key: Key,
  values: Record<string, string | number> = {},
): string {
  return dictionaries[language][key].replace(/\{(\w+)\}/g, (_, name: string) =>
    String(values[name] ?? ''),
  );
}
