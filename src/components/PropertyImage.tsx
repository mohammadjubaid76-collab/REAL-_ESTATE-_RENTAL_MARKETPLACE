import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { resolvePropertyImage } from '../data/seedPreview';
import { Property } from '../types/rentease';

interface PropertyImageProps {
  property: Pick<Property, 'property_id' | 'title' | 'image_url' | 'city'>;
  className?: string;
}

export function PropertyImage({ property, className = '' }: PropertyImageProps) {
  const [failed, setFailed] = useState(false);
  const src = resolvePropertyImage(property);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-stone-200 via-stone-100 to-zinc-200 text-zinc-600 p-6 text-center ${className}`}
      >
        <Building2 className="h-8 w-8 text-zinc-500 mb-2" strokeWidth={1.5} />
        <p className="text-sm font-semibold text-zinc-800 line-clamp-1">{property.title}</p>
        <p className="text-xs text-zinc-500 mt-0.5">{property.city}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={property.title}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
