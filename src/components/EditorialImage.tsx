import { useState } from 'react';
import { Award } from 'lucide-react';

interface EditorialImageProps {
  src?: string;
  alt: string;
  fallbackTitle: string;
  fallbackSubtitle?: string;
  className?: string;
  imgClassName?: string;
}

export function EditorialImage({
  src,
  alt,
  fallbackTitle,
  fallbackSubtitle,
  className = '',
  imgClassName = '',
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-[#EAEFE9] flex flex-col items-start justify-end p-6 border border-[#D4DDD4] ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          className="absolute inset-0 opacity-35 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 20%, rgba(194, 65, 12, 0.22), transparent 55%), radial-gradient(circle at 15% 85%, rgba(30, 77, 59, 0.14), transparent 55%)',
          }}
        />
        <div className="relative z-10 space-y-1.5">
          <Award className="w-5 h-5 text-[#14532D]" aria-hidden="true" />
          <p className="font-editorial text-xl leading-snug text-[#14261E]">{fallbackTitle}</p>
          {fallbackSubtitle ? (
            <p className="text-xs text-[#5D6B63]">{fallbackSubtitle}</p>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#E3EAE3] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
