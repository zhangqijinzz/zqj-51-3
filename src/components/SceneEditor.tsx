import { useState, useMemo, useEffect } from 'react';
import { X, Plus, Trash2, Check, AlertTriangle } from 'lucide-react';
import type { Scene } from '@/types';
import {
  AVAILABLE_TAGS,
  EMOJI_OPTIONS,
  BG_COLOR_OPTIONS,
  checkPeakHoursOverlap,
  hasPeakHoursOverlap,
  generateSceneId,
} from '@/services/CustomScenesService';
import { useAppStore } from '@/store/useAppStore';

interface SceneEditorProps {
  scene?: Scene | null;
  isOpen: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
}

export default function SceneEditor({ scene, isOpen, onClose, mode }: SceneEditorProps) {
  const { addCustomScene, updateCustomScene } = useAppStore();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [emoji, setEmoji] = useState('🎪');
  const [bgColor, setBgColor] = useState('#2c3e50');
  const [trafficPerHour, setTrafficPerHour] = useState(150);
  const [stayRate, setStayRate] = useState(0.35);
  const [avgSpend, setAvgSpend] = useState(25);
  const [priceSensitivity, setPriceSensitivity] = useState(0.5);
  const [preferredTags, setPreferredTags] = useState<string[]>([]);
  const [peakHours, setPeakHours] = useState<[number, number][]>([[18, 20]]);

  const overlappingPairs = useMemo(() => checkPeakHoursOverlap(peakHours), [peakHours]);
  const hasOverlap = useMemo(() => hasPeakHoursOverlap(peakHours), [peakHours]);

  const isHourOverlapping = (index: number): boolean => {
    return overlappingPairs.some((pair) => pair.includes(index));
  };

  useEffect(() => {
    if (isOpen && scene) {
      setName(scene.name);
      setDescription(scene.description);
      setEmoji(scene.emoji);
      setBgColor(scene.bgColor);
      setTrafficPerHour(scene.trafficPerHour);
      setStayRate(scene.stayRate);
      setAvgSpend(scene.avgSpend);
      setPriceSensitivity(scene.priceSensitivity);
      setPreferredTags([...scene.preferredTags]);
      setPeakHours(scene.peakHours.map((h) => [...h] as [number, number]));
    } else if (isOpen && mode === 'create') {
      setName('');
      setDescription('');
      setEmoji('🎪');
      setBgColor('#2c3e50');
      setTrafficPerHour(150);
      setStayRate(0.35);
      setAvgSpend(25);
      setPriceSensitivity(0.5);
      setPreferredTags([]);
      setPeakHours([[18, 20]]);
    }
  }, [isOpen, scene, mode]);

  const handleTagToggle = (tag: string) => {
    if (preferredTags.includes(tag)) {
      setPreferredTags(preferredTags.filter((t) => t !== tag));
    } else {
      setPreferredTags([...preferredTags, tag]);
    }
  };

  const handleAddPeakHour = () => {
    if (peakHours.length >= 6) return;
    const lastEnd = peakHours.length > 0 ? Math.min(22, peakHours[peakHours.length - 1][1] + 2) : 18;
    const newEnd = Math.min(23, lastEnd + 2);
    setPeakHours([...peakHours, [lastEnd, newEnd] as [number, number]]);
  };

  const handleRemovePeakHour = (index: number) => {
    if (peakHours.length <= 1) return;
    setPeakHours(peakHours.filter((_, i) => i !== index));
  };

  const handlePeakHourChange = (index: number, field: 'start' | 'end', value: number) => {
    const newHours = peakHours.map((h, i) => {
      if (i !== index) return h;
      if (field === 'start') {
        return [value, Math.max(value + 1, h[1])] as [number, number];
      }
      return [Math.min(h[0], value - 1), value] as [number, number];
    });
    setPeakHours(newHours);
  };

  const handleSave = () => {
    if (!name.trim() || hasOverlap || preferredTags.length === 0) return;

    const sceneData: Scene = {
      id: scene?.id || generateSceneId(),
      name: name.trim(),
      description: description.trim(),
      emoji,
      bgColor,
      trafficPerHour,
      stayRate,
      avgSpend,
      preferredTags,
      priceSensitivity,
      peakHours,
    };

    if (mode === 'create') {
      addCustomScene(sceneData);
    } else {
      updateCustomScene(sceneData.id, sceneData);
    }

    onClose();
  };

  const canSave = name.trim().length > 0 && preferredTags.length > 0 && !hasOverlap;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">
            {mode === 'create' ? '✨ 创建自定义场景' : '✏️ 编辑场景'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                场景名称
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="给你的场景起个名字"
                maxLength={20}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                场景描述
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="简单描述一下这个场景"
                maxLength={60}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                场景图标
              </label>
              <div className="flex flex-wrap gap-2">
                {EMOJI_OPTIONS.map((e) => (
                  <button
                    key={e}
                    onClick={() => setEmoji(e)}
                    className={`w-10 h-10 rounded-xl text-xl transition-all ${
                      emoji === e
                        ? 'bg-orange-100 ring-2 ring-orange-400 scale-110'
                        : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                背景色
              </label>
              <div className="flex flex-wrap gap-2">
                {BG_COLOR_OPTIONS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setBgColor(color)}
                    className={`w-10 h-10 rounded-xl transition-all ${
                      bgColor === color
                        ? 'ring-2 ring-orange-400 ring-offset-2 scale-110'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-orange-50 to-pink-50 rounded-2xl p-5">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <span>⚙️</span> 核心参数配置
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-gray-700">客流量（人/小时）</label>
                  <span className="text-sm font-bold text-orange-600">{trafficPerHour}</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="500"
                  step="10"
                  value={trafficPerHour}
                  onChange={(e) => setTrafficPerHour(parseInt(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>冷清</span>
                  <span>火爆</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-gray-700">驻足率</label>
                  <span className="text-sm font-bold text-orange-600">
                    {Math.round(stayRate * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="0.8"
                  step="0.05"
                  value={stayRate}
                  onChange={(e) => setStayRate(parseFloat(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>匆匆路过</span>
                  <span>逛一逛</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-gray-700">客单价（元）</label>
                  <span className="text-sm font-bold text-orange-600">¥{avgSpend}</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="100"
                  step="1"
                  value={avgSpend}
                  onChange={(e) => setAvgSpend(parseInt(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>便宜</span>
                  <span>高端</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-gray-700">价格敏感度</label>
                  <span className="text-sm font-bold text-orange-600">
                    {Math.round(priceSensitivity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={priceSensitivity}
                  onChange={(e) => setPriceSensitivity(parseFloat(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>不在乎价格</span>
                  <span>越便宜越好</span>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              偏好标签 <span className="text-gray-400 font-normal">（至少选择1个）</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_TAGS.map((tag) => {
                const isSelected = preferredTags.includes(tag);
                return (
                  <button
                    key={tag}
                    onClick={() => handleTagToggle(tag)}
                    className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                      isSelected
                        ? 'bg-orange-500 text-white shadow-md'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 inline mr-1" />}
                    {tag}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-gray-400 mt-2">
              已选 {preferredTags.length} 个标签
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-gray-700">
                高峰时段 <span className="text-gray-400 font-normal">（可设置多段）</span>
              </label>
              <button
                onClick={handleAddPeakHour}
                disabled={peakHours.length >= 6}
                className="flex items-center gap-1 px-3 py-1.5 text-sm text-orange-600 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
                添加时段
              </button>
            </div>

            {hasOverlap && (
              <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-700">时段重叠警告</p>
                  <p className="text-xs text-red-600">高峰时段不能有重叠，请调整时间范围</p>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {peakHours.map(([start, end], index) => (
                <div
                  key={index}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${
                    isHourOverlapping(index)
                      ? 'bg-red-50 border-red-300'
                      : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <span className="text-sm font-medium text-gray-500 w-16">
                    时段 {index + 1}
                  </span>
                  <select
                    value={start}
                    onChange={(e) => handlePeakHourChange(index, 'start', parseInt(e.target.value))}
                    className={`px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-orange-400 ${
                      isHourOverlapping(index)
                        ? 'border-red-300 bg-red-50 text-red-700'
                        : 'border-gray-200 bg-white'
                    }`}
                  >
                    {Array.from({ length: 24 }).map((_, i) => (
                      <option key={i} value={i}>
                        {i.toString().padStart(2, '0')}:00
                      </option>
                    ))}
                  </select>
                  <span className="text-gray-400">—</span>
                  <select
                    value={end}
                    onChange={(e) => handlePeakHourChange(index, 'end', parseInt(e.target.value))}
                    className={`px-3 py-2 rounded-lg text-sm border focus:ring-2 focus:ring-orange-400 ${
                      isHourOverlapping(index)
                        ? 'border-red-300 bg-red-50 text-red-700'
                        : 'border-gray-200 bg-white'
                    }`}
                  >
                    {Array.from({ length: 24 }).map((_, i) => (
                      <option key={i} value={i}>
                        {i.toString().padStart(2, '0')}:00
                      </option>
                    ))}
                  </select>
                  <div className="flex-1" />
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    isHourOverlapping(index)
                      ? 'bg-red-200 text-red-700'
                      : 'bg-green-100 text-green-700'
                  }`}>
                    {isHourOverlapping(index) ? '⚠ 重叠' : '✓ 正常'}
                  </span>
                  <button
                    onClick={() => handleRemovePeakHour(index)}
                    disabled={peakHours.length <= 1}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <p className="text-xs text-gray-400 mt-2">
              提示：高峰时段客流是平时的 1.8 倍，最多可设置 6 段
            </p>
          </div>

          <div className="bg-gray-50 rounded-2xl p-5">
            <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
              <span>👁️</span> 预览
            </h3>
            <div
              className="rounded-xl overflow-hidden shadow-lg max-w-xs"
              style={{ backgroundColor: bgColor }}
            >
              <div className="p-4 text-white">
                <div className="text-3xl mb-2">{emoji}</div>
                <h4 className="font-bold mb-1">{name || '场景名称'}</h4>
                <p className="text-xs text-white/70 mb-3">
                  {description || '场景描述会显示在这里'}
                </p>
                <div className="flex flex-wrap gap-1">
                  {preferredTags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                  {preferredTags.length === 0 && (
                    <span className="text-[10px] text-white/40">选择标签后显示</span>
                  )}
                </div>
              </div>
              <div className="px-4 py-3 bg-black/30 backdrop-blur-sm text-xs text-white/90 grid grid-cols-3 gap-2">
                <div>
                  <span className="block text-white/60 text-[10px]">客流/h</span>
                  <span className="font-bold">{trafficPerHour}</span>
                </div>
                <div>
                  <span className="block text-white/60 text-[10px]">驻足率</span>
                  <span className="font-bold">{Math.round(stayRate * 100)}%</span>
                </div>
                <div>
                  <span className="block text-white/60 text-[10px]">客单价</span>
                  <span className="font-bold">¥{avgSpend}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors font-medium"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            disabled={!canSave}
            className="px-6 py-2.5 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-orange-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none"
          >
            {mode === 'create' ? '创建场景' : '保存修改'}
          </button>
        </div>
      </div>
    </div>
  );
}
