import type { Scene } from '@/types';

const CUSTOM_SCENES_KEY = 'stall-simulator-custom-scenes';

export function loadCustomScenes(): Scene[] {
  try {
    const raw = localStorage.getItem(CUSTOM_SCENES_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    console.error('Failed to load custom scenes', e);
    return [];
  }
}

export function saveCustomScenes(scenes: Scene[]): void {
  try {
    localStorage.setItem(CUSTOM_SCENES_KEY, JSON.stringify(scenes));
  } catch (e) {
    console.error('Failed to save custom scenes', e);
  }
}

export function addCustomScene(scene: Scene): Scene[] {
  const scenes = loadCustomScenes();
  scenes.push(scene);
  saveCustomScenes(scenes);
  return scenes;
}

export function updateCustomScene(id: string, updates: Partial<Scene>): Scene[] {
  const scenes = loadCustomScenes();
  const index = scenes.findIndex((s) => s.id === id);
  if (index !== -1) {
    scenes[index] = { ...scenes[index], ...updates };
    saveCustomScenes(scenes);
  }
  return scenes;
}

export function deleteCustomScene(id: string): Scene[] {
  const scenes = loadCustomScenes().filter((s) => s.id !== id);
  saveCustomScenes(scenes);
  return scenes;
}

export function generateSceneId(): string {
  return `custom-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function checkPeakHoursOverlap(hours: [number, number][]): number[][] {
  const overlaps: number[][] = [];
  const sorted = [...hours].sort((a, b) => a[0] - b[0]);

  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const [s1Start, s1End] = sorted[i];
      const [s2Start, s2End] = sorted[j];
      if (s2Start <= s1End) {
        const idxI = hours.indexOf(sorted[i]);
        const idxJ = hours.indexOf(sorted[j]);
        overlaps.push([idxI, idxJ]);
      }
    }
  }

  return overlaps;
}

export function hasPeakHoursOverlap(hours: [number, number][]): boolean {
  return checkPeakHoursOverlap(hours).length > 0;
}

export const AVAILABLE_TAGS = [
  '热食', '甜品', '饮品', '网红', '夜间', '高性价比', '年轻人喜爱',
  '小礼品', '可爱', '文创', '手工', '治愈系', '绿植', '文艺',
  '拍照好看', '实用', '特色', '经典', '饱腹', '凉品', '清爽',
  '夏季畅销', '甜', '节日', '小朋友喜爱', '女生喜爱', '环保',
];

export const EMOJI_OPTIONS = [
  '🌃', '🎓', '🎨', '🏙️', '🏖️', '🌲', '🏪', '🎡',
  '🌆', '🌇', '🌉', '🏛️', '⛺', '🎪', '🛍️', '🍜',
];

export const BG_COLOR_OPTIONS = [
  '#1a1a2e', '#2d4a3e', '#3d3456', '#2c3e50',
  '#4a3728', '#1e3a5f', '#2d5a3d', '#5c3d5e',
  '#3d4a5c', '#5c4a3d', '#2d5a5c', '#5c2d3d',
];
