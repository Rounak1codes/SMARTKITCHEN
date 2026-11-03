import React from 'react';
import { 
  Package, Milk, Utensils, Leaf, Droplet, 
  Sparkles, CircleDot, Coffee, Egg, Apple 
} from 'lucide-react';

interface Props {
  category?: string;
  name?: string;
  className?: string;
  size?: 'sm' | 'md';
}

export const IngredientIcon: React.FC<Props> = ({ 
  category = '', 
  name = '', 
  className = '',
  size = 'md' 
}) => {
  const cat = (category || '').toLowerCase();
  const n = (name || '').toLowerCase();

  let IconComponent = Package;

  if (cat.includes('dairy') || n.includes('milk') || n.includes('paneer') || n.includes('curd') || n.includes('yogurt') || n.includes('cream')) {
    IconComponent = Milk;
  } else if (cat.includes('grain') || cat.includes('cereal') || cat.includes('flour') || n.includes('rice') || n.includes('atta') || n.includes('wheat') || n.includes('poha')) {
    IconComponent = Utensils;
  } else if (cat.includes('veg') || cat.includes('produce') || n.includes('onion') || n.includes('potato') || n.includes('tomato') || n.includes('coriander') || n.includes('garlic')) {
    IconComponent = Leaf;
  } else if (cat.includes('oil') || cat.includes('ghee') || n.includes('oil') || n.includes('ghee')) {
    IconComponent = Droplet;
  } else if (cat.includes('spice') || cat.includes('masala') || n.includes('pepper') || n.includes('chilli') || n.includes('turmeric') || n.includes('cumin')) {
    IconComponent = Sparkles;
  } else if (cat.includes('pulse') || cat.includes('dal') || cat.includes('lentil') || n.includes('dal') || n.includes('moong') || n.includes('chana')) {
    IconComponent = CircleDot;
  } else if (cat.includes('beverage') || n.includes('tea') || n.includes('coffee') || n.includes('chai')) {
    IconComponent = Coffee;
  } else if (cat.includes('egg') || n.includes('egg')) {
    IconComponent = Egg;
  } else if (cat.includes('fruit') || n.includes('apple') || n.includes('banana')) {
    IconComponent = Apple;
  }

  const containerSizes = size === 'sm' ? 'w-6 h-6 rounded-md' : 'w-7 h-7 rounded-lg';
  const iconSizes = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  return (
    <div className={`${containerSizes} bg-neutral-100 text-neutral-600 border border-neutral-200/70 flex items-center justify-center flex-shrink-0 transition-colors ${className}`}>
      <IconComponent className={`${iconSizes} stroke-[1.75]`} />
    </div>
  );
};

