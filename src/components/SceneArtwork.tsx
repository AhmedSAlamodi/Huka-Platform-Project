import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import type { SceneActivity } from '../types/huka.ts';

const SCENE_IMAGE_PATHS: Record<string, string> = {
  'garden-day': '/src/assets/images/scene_garden_day_1796146208275.jpg',
  'grandma-kitchen': '/src/assets/images/scene_grandma_kitchen_1796146209092.jpg',
  'sunny-market': '/src/assets/images/scene_sunny_market_1796283419154.jpg',
  'lost-kite': '/src/assets/images/scene_lost_kite_1796146211277.jpg',
  'rainy-rescue': '/src/assets/images/scene_rainy_rescue_1796146210588.jpg',
  'mountain-camp': '/src/assets/images/scene_mountain_camp_1796283419662.jpg',
  'bicycle-race': '/src/assets/images/scene_bicycle_race_1796283420050.jpg',
  'space-voyage': '/src/assets/images/scene_space_voyage_1796146210666.jpg',
  'secret-lantern': '/src/assets/images/scene_secret_lantern_1796146210757.jpg',
  'island-treasure': '/src/assets/images/scene_island_treasure_1796283420470.jpg',
};

interface SceneArtworkProps {
  scene: SceneActivity;
  className?: string;
}

export function SceneArtwork({ scene, className = '' }: SceneArtworkProps) {
  const [hasError, setHasError] = useState(false);
  const src = SCENE_IMAGE_PATHS[scene.id];

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-sky-50 via-amber-50/70 to-emerald-50 text-slate-700 p-6 ${className}`}
      >
        <BookOpen className="w-10 h-10 text-[#0EA5E9]" aria-hidden="true" />
        <p className="font-secondary font-bold text-base text-slate-900 text-center">
          {scene.title}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={scene.imageAlt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
