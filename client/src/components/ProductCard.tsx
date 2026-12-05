import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Layers } from 'lucide-react';
import { Product } from '../services/api';
import { resolveProductImageUrl, handleImageError } from '../utils/imageUtils';

interface ProductCardProps {
  product: Product;
  userCollegeCode?: string | null;
  variant?: 'default' | 'editorial';
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, userCollegeCode, variant = 'default' }) => {
  const isAvailable = Boolean(product.is_available);

  const primaryImage = resolveProductImageUrl(product.image_url, product.images);

  // Safe images count resolution
  const imageList = Array.isArray(product.images)
    ? product.images
    : typeof product.images === 'string'
    ? (() => {
        try {
          return JSON.parse(product.images);
        } catch {
          return [];
        }
      })()
    : [];

  const totalPhotos = Math.max(imageList.length, product.image_url ? 1 : 0);

  // Estimate a realistic reference original MRP to highlight recommerce savings
  const estimatedOriginalMrp = Math.round(product.sell_price * 1.45);
  const savingsPercent = Math.round(((estimatedOriginalMrp - product.sell_price) / estimatedOriginalMrp) * 100);

  if (variant === 'editorial') {
    return (
      <div className="group mk-card rounded-[24px] p-3 sm:p-3.5 transition-all duration-300 flex flex-row sm:flex-col justify-between gap-3.5 sm:gap-3 h-full hover:-translate-y-1">
        {/* Polaroid-inspired Product Image Frame */}
        <div className="relative w-28 sm:w-full aspect-square sm:aspect-[4/3] shrink-0 rounded-[16px] overflow-hidden mk-photo-frame">
          <img
            src={primaryImage}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            loading="lazy"
            onError={handleImageError}
          />

          {/* Top Badges (desktop/tablet) */}
          <div className="hidden sm:flex absolute top-2.5 left-2.5 right-2.5 items-center justify-between gap-1.5 pointer-events-none">
            <span className="px-2.5 py-1 text-[10px] font-bold tracking-wide uppercase rounded-full bg-[#FCFBF7]/95 dark:bg-[#101A14]/95 text-[#153E2C] dark:text-[#F3F5EA] border border-[#153E2C]/15 dark:border-[#232C27] shadow-sm truncate max-w-[60%]">
              {product.category}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {totalPhotos > 1 && (
                <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-[#153E2C]/90 dark:bg-[#101A14]/95 text-[#FCFBF7] dark:text-[#F3F5EA] border border-transparent dark:border-[#232C27] flex items-center gap-1 shadow-sm">
                  <Layers className="w-3 h-3" />
                  <span>{totalPhotos}</span>
                </span>
              )}
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-[#D8EBCD] dark:bg-[#15211A]/95 text-[#153E2C] dark:text-[#C6DE41] border border-[#18803D]/25 dark:border-[#C6DE41]/45 flex items-center gap-1 shadow-sm">
                <ShieldCheck className="w-3 h-3" />
                <span>Verified</span>
              </span>
            </div>
          </div>

          {/* Availability pill at bottom of image */}
          <div className="hidden sm:block absolute bottom-2.5 left-2.5 right-2.5 pointer-events-none">
            {isAvailable ? (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FCFBF7]/95 dark:bg-[#101A14]/95 text-[#153E2C] dark:text-[#F3F5EA] text-[11px] font-semibold border border-[#18803D]/25 dark:border-[#232C27] shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[#18803D] dark:bg-[#C6DE41] animate-pulse" />
                <span className="truncate">Ready at {userCollegeCode || 'Campus'}</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EAE5D6]/95 dark:bg-[#101A14]/95 text-[#464E43] dark:text-[#AEB8AF] text-[11px] font-medium border border-[#171A12]/15 dark:border-[#232C27]">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                <span className="truncate">Waitlist at {userCollegeCode || 'Campus'}</span>
              </div>
            )}
          </div>
        </div>

        {/* Card Content */}
        <div className="flex flex-col flex-grow justify-between gap-2.5 min-w-0 py-0.5 sm:px-0.5">
          <div className="space-y-1">
            {/* Mobile category & verified row */}
            <div className="flex sm:hidden items-center justify-between gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#153E2C] dark:text-[#AEB8AF] truncate">
                {product.category}
              </span>
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#18803D] dark:text-[#C6DE41] shrink-0">
                <ShieldCheck className="w-3 h-3" />
                Verified
              </span>
            </div>

            <h3 className="mk-display font-bold text-[15px] sm:text-[16px] leading-snug line-clamp-1 text-[var(--mk-card-ink)]">
              {product.name}
            </h3>
            <p className="text-[12px] line-clamp-2 leading-relaxed text-[var(--mk-card-muted)]">
              {product.description}
            </p>
          </div>

          {/* Price Tag & Action Row */}
          <div className="pt-2.5 border-t border-[#171A12]/10 dark:border-[#26352B] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="mk-price-tag mk-mono-price px-2.5 py-1 rounded-lg text-[14px] sm:text-[15px] font-bold leading-none">
                ₹{product.sell_price.toLocaleString('en-IN')}
              </span>
              <span className="sm:hidden text-[10px] font-semibold text-[var(--mk-card-muted)]">
                {isAvailable ? 'In Stock' : 'Waitlist'}
              </span>
            </div>

            <Link
              to={`/buy/${product.id}`}
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-bold transition-all flex items-center gap-1 shrink-0 ${
                isAvailable
                  ? 'bg-[#153E2C] hover:bg-[#18803D] text-[#FCFBF7] dark:bg-[#C6DE41] dark:hover:bg-[#D6F04A] dark:text-[#101A14] shadow-sm hover:scale-105 active:scale-95'
                  : 'bg-[#EAE5D6] hover:bg-[#D5D0C1] text-[#171A12] dark:bg-[#15211A] dark:hover:bg-[#232C27] dark:text-[#F3F5EA] border border-[#171A12]/15 dark:border-[#232C27]'
              }`}
            >
              <span>{isAvailable ? 'View Details' : 'View'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group bg-[#12160F] dark:bg-[#12160F] light:bg-[#FFFFFF] border border-[#C6DE41]/20 dark:border-[#C6DE41]/20 light:border-[#DFE5D5] rounded-[28px] p-3 shadow-shop-card hover:shadow-shop-card-hover transition-all duration-300 flex flex-col justify-between hover:-translate-y-1 hover:border-[#C6DE41]/50">
      {/* Product Image Area with 20px radius */}
      <div className="relative aspect-square w-full rounded-[20px] overflow-hidden bg-[#181D14] dark:bg-[#181D14] light:bg-[#EEF2E6]">
        <img
          src={primaryImage}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
          onError={handleImageError}
        />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
          <span className="px-2.5 py-1 text-[11px] font-semibold tracking-tight rounded-full bg-[#090B09]/90 dark:bg-[#090B09]/90 light:bg-white/95 text-white dark:text-white light:text-[#171B13] shadow-shop-pill backdrop-blur-sm border border-[#C6DE41]/30 dark:border-[#C6DE41]/30 light:border-[#DFE5D5]">
            {product.category}
          </span>
          <div className="flex items-center gap-1">
            {totalPhotos > 1 && (
              <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-black/75 dark:bg-black/75 light:bg-white/90 text-white dark:text-white light:text-[#171B13] backdrop-blur-sm flex items-center gap-1 border border-white/15 dark:border-white/15 light:border-[#DFE5D5]">
                <Layers className="w-3 h-3" />
                <span>{totalPhotos}</span>
              </span>
            )}
            <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-[#C6DE41]/20 text-[#C6DE41] shadow-shop-pill backdrop-blur-sm flex items-center gap-0.5 border border-[#C6DE41]/40">
              <ShieldCheck className="w-3 h-3 text-[#C6DE41]" />
              <span>Verified</span>
            </span>
          </div>
        </div>

        {/* Availability tag at bottom inside image */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 pointer-events-none">
          {isAvailable ? (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#090B09]/90 dark:bg-[#090B09]/90 light:bg-white/95 backdrop-blur-md text-white dark:text-white light:text-[#171B13] text-[11px] font-medium shadow-shop-pill border border-[#C6DE41]/30 dark:border-[#C6DE41]/30 light:border-[#DFE5D5]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C6DE41] animate-pulse shadow-[0_0_6px_#C6DE41]" />
              <span className="truncate">Ready at {userCollegeCode || 'Campus'}</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/85 dark:bg-black/85 light:bg-white/95 backdrop-blur-md text-zinc-300 dark:text-zinc-300 light:text-[#57614E] text-[11px] font-normal border border-white/15 dark:border-white/15 light:border-[#DFE5D5]">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span className="truncate">Waitlist at {userCollegeCode || 'Campus'}</span>
            </div>
          )}
        </div>
      </div>

      {/* Card Content */}
      <div className="pt-3 px-1 pb-1 flex flex-col flex-grow justify-between gap-3">
        <div>
          <h3 className="font-semibold text-white dark:text-white light:text-[#171B13] text-[15px] group-hover:text-[#C6DE41] light:group-hover:text-[#7E9E0A] transition-colors leading-snug line-clamp-1 tracking-tight">
            {product.name}
          </h3>
          <p className="text-[12px] text-zinc-400 dark:text-zinc-400 light:text-[#57614E] line-clamp-1 mt-0.5 leading-relaxed tracking-tight">
            {product.description}
          </p>
        </div>

        {/* Pricing & Recommerce Savings Indicator */}
        <div className="pt-2 border-t border-white/10 dark:border-white/10 light:border-[#DFE5D5] flex items-center justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[17px] font-bold text-white dark:text-white light:text-[#171B13] tracking-tight">
                ₹{product.sell_price.toLocaleString('en-IN')}
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-500 light:text-[#78826F] line-through">
                ₹{estimatedOriginalMrp.toLocaleString('en-IN')}
              </span>
            </div>
            <span className="text-[10px] font-bold text-[#C6DE41] dark:text-[#C6DE41] light:text-[#7E9E0A] bg-[#C6DE41]/15 dark:bg-[#C6DE41]/15 light:bg-[#C6DE41]/20 px-1.5 py-0.2 rounded-full inline-block border border-[#C6DE41]/25 dark:border-[#C6DE41]/25 light:border-[#DFE5D5]">
              Save {savingsPercent}%
            </span>
          </div>

          <Link
            to={`/buy/${product.id}`}
            className={`px-3.5 py-1.5 rounded-full text-[12px] font-bold transition-all flex items-center gap-1 shrink-0 ${
              isAvailable
                ? 'bg-[#C6DE41] hover:bg-[#D7EF59] text-[#090B09] shadow-shop-pill shadow-[0_0_12px_rgba(198,222,65,0.25)] hover:scale-105 active:scale-95'
                : 'bg-white/10 hover:bg-white/20 text-white dark:text-white light:bg-[#F3F5EC] light:hover:bg-[#E8ECE0] light:text-[#171B13] border border-white/20 dark:border-white/20 light:border-[#DFE5D5]'
            }`}
          >
            <span>{isAvailable ? 'Buy' : 'View'}</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
};
export default ProductCard;
