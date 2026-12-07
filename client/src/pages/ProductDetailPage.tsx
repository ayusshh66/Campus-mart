import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { api, Product } from '../services/api';
import { resolveProductImageUrl, handleImageError, DEFAULT_FALLBACK_IMAGE } from '../utils/imageUtils';
import { 
  CheckCircle2, 
  AlertCircle, 
  MapPin, 
  ArrowLeft, 
  ShoppingBag, 
  ShieldCheck, 
  Clock, 
  Check,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
  Shield,
  Layers,
  Banknote,
  Truck
} from 'lucide-react';

export const ProductDetailPage: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const { user, selectedCollegeId } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [notes, setNotes] = useState<string>('');
  const [showModal, setShowModal] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Gallery state
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!productId) return;
      setLoading(true);
      try {
        const data = await api.getProductById(productId, selectedCollegeId || undefined);
        setProduct(data);
      } catch (err: any) {
        setError(err.message || 'Product not found');
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [productId, selectedCollegeId, user]);

  const handleBuySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }

    if (!product) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await api.submitBuyRequest({
        product_id: product.id,
        notes,
        college_id: product.college_id || undefined,
      });
      setSuccessMessage(res.message);
      setShowModal(false);
    } catch (err: any) {
      setError(err.message || 'Failed to submit buy request');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 h-96 bg-white rounded-[28px] border border-slate-200 animate-shimmer" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-8 bg-white rounded-full w-3/4 animate-shimmer" />
            <div className="h-4 bg-white rounded-full w-1/2 animate-shimmer" />
            <div className="h-28 bg-white rounded-[28px] animate-shimmer" />
            <div className="h-14 bg-white rounded-full animate-shimmer" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="w-14 h-14 rounded-full bg-[#12160F] text-stone-400 border border-white/10 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-white tracking-tight">Product Not Found</h2>
        <p className="text-stone-400 text-[13px] mt-1 mb-6">The product you are looking for does not exist or has been archived.</p>
        <Link to="/buy" className="px-5 py-2.5 bg-[#C6DE41] text-[#090B09] text-[13px] font-bold rounded-full shadow-[0_0_15px_rgba(198,222,65,0.25)] hover:bg-[#D7EF59] transition-all">
          Return to Catalog
        </Link>
      </div>
    );
  }

  const rawImages = product.images;
  const imageList: string[] = Array.isArray(rawImages)
    ? rawImages
    : typeof rawImages === 'string'
    ? (() => {
        try {
          return JSON.parse(rawImages);
        } catch {
          return [];
        }
      })()
    : [];

  const rawGallery =
    imageList.length > 0
      ? imageList
      : product.image_url
      ? [product.image_url]
      : [];

  const galleryImages = rawGallery.length > 0
    ? rawGallery.map((img) => resolveProductImageUrl(img))
    : [DEFAULT_FALLBACK_IMAGE];

  const isAvailable = Boolean(product.is_available);
  const collegeName = product.college_code || (user ? user.college.code : 'Your Campus');

  // Retail comparison
  const estimatedOriginalPrice = Math.round(product.sell_price * 1.45);
  const savings = Math.round(((estimatedOriginalPrice - product.sell_price) / estimatedOriginalPrice) * 100);

  return (
    <div className="min-h-screen bg-[#F6F2E1] dark:bg-[#182720] bg-[radial-gradient(#DED7BE_1px,transparent_1px)] dark:bg-[radial-gradient(#243E2C_1px,transparent_1px)] [background-size:18px_18px] text-[#171A12] dark:text-[#F3F2DE] py-6 sm:py-10 transition-colors duration-200">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-5">
      
      {/* Back button */}
      <div>
        <Link
          to="/buy"
          className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#153E2C] dark:text-[#C2CCC3] hover:text-[#18803D] dark:hover:text-[#C6DE40] transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Catalog</span>
        </Link>
      </div>

      {/* Success Notification Banner */}
      {successMessage && (
        <div className="p-5 bg-[#12160F] border border-[#C6DE41]/40 rounded-[28px] flex items-start gap-4 text-white shadow-lg animate-fade-in">
          <div className="w-8 h-8 rounded-full bg-[#C6DE41] text-[#090B09] flex items-center justify-center shrink-0 font-bold">
            <Check className="w-4 h-4 text-[#090B09]" />
          </div>
          <div>
            <h3 className="font-semibold text-[15px] tracking-tight text-white">Request Submitted Successfully!</h3>
            <p className="text-[13px] text-zinc-300 mt-0.5 leading-relaxed">
              {successMessage}
            </p>
            <div className="mt-3 flex gap-4 text-[12px] font-medium">
              <Link to="/profile" className="text-[#C6DE41] underline hover:text-[#D7EF59]">
                View in My Profile
              </Link>
              <Link to="/buy" className="text-[#C6DE41] underline hover:text-[#D7EF59]">
                Browse More Gear
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Product Showcase Card (2-column 50/50 editorial layout) */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="bg-[#FCFBF7] dark:bg-[#101A14] rounded-[28px] border border-[#153E2C]/15 dark:border-[#293B2D] shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 gap-0"
      >
        
        {/* Left Column: Polaroid-inspired Editorial Gallery (50%) */}
        <div className="flex flex-col bg-[#F6F2E1]/55 dark:bg-[#090C08]/55 border-b lg:border-b-0 lg:border-r border-[#153E2C]/15 dark:border-[#293B2D] p-3.5 sm:p-5">
          
          {/* Polaroid-inspired Image Frame */}
          <div className="flex-1 flex flex-col rounded-[22px] bg-[#FCFBF7] dark:bg-[#090C08] p-2 sm:p-2.5 border border-[#153E2C]/15 dark:border-[#293B2D] shadow-md">
            <div className="relative flex-1 min-h-[320px] sm:min-h-[400px] lg:min-h-[520px] w-full rounded-[15px] overflow-hidden bg-[#EAE5D6] dark:bg-[#090C08] flex items-center justify-center group">
              <AnimatePresence mode="wait">
                <motion.img
                  key={galleryImages[activeImageIndex] || activeImageIndex}
                  initial={{ opacity: 0.4, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.4 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  src={galleryImages[activeImageIndex] || DEFAULT_FALLBACK_IMAGE}
                  alt={product.name}
                  className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03] cursor-zoom-in"
                  onClick={() => setLightboxOpen(true)}
                  onError={handleImageError}
                />
              </AnimatePresence>

              {/* Category tag */}
              <div className="absolute top-3 left-3">
                <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-[#FCFBF7]/95 dark:bg-[#101A14]/95 text-[#153E2C] dark:text-[#F3F2DE] shadow-sm backdrop-blur-sm border border-[#153E2C]/15 dark:border-[#293B2D]">
                  {product.category}
                </span>
              </div>

              {/* Click to zoom lightbox trigger */}
              <button
                onClick={() => setLightboxOpen(true)}
                className="absolute top-3 right-3 p-2 rounded-full bg-[#FCFBF7]/95 dark:bg-[#101A14]/95 hover:bg-[#D9ECCD] dark:hover:bg-[#243E2C] text-[#153E2C] dark:text-[#F3F2DE] shadow-sm backdrop-blur-sm transition-all border border-[#153E2C]/15 dark:border-[#293B2D]"
                title="Click to enlarge image"
              >
                <Maximize2 className="w-4 h-4" />
              </button>

              {/* Photo Counter Pill */}
              {galleryImages.length > 1 && (
                <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-[#153E2C]/85 dark:bg-[#101A14]/90 text-[#FCFBF7] dark:text-[#F3F2DE] text-[11px] font-semibold backdrop-blur-sm flex items-center gap-1.5 border border-white/15 dark:border-[#293B2D]">
                  <Layers className="w-3.5 h-3.5" />
                  <span>{activeImageIndex + 1} of {galleryImages.length}</span>
                </div>
              )}
            </div>
          </div>

          {/* Thumbnail Strip */}
          {galleryImages.length > 1 && (
            <div className="mt-4 flex items-center gap-2.5 overflow-x-auto pt-1 pb-0.5">
              {galleryImages.map((img, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`w-14 h-14 rounded-[12px] overflow-hidden border-2 transition-all shrink-0 ${
                    activeImageIndex === idx
                      ? 'border-[#18803D] dark:border-[#C6DE40] ring-2 ring-[#18803D]/25 dark:ring-[#C6DE40]/30 scale-95 shadow-sm'
                      : 'border-[#153E2C]/15 dark:border-[#293B2D] opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`Angle ${idx + 1}`} className="w-full h-full object-cover" onError={handleImageError} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Product Information & Quality Assurance (50%) */}
        <div className="p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            
            {/* 1. Campus-specific availability badge */}
            <div>
              {isAvailable ? (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D9ECCD] dark:bg-[#243E2C] border border-[#18803D]/25 dark:border-[#C6DE40]/35 text-[#153E2C] dark:text-[#C6DE40] text-[11px] font-bold">
                  <span className="w-2 h-2 rounded-full bg-[#18803D] dark:bg-[#C6DE40] animate-pulse" />
                  <span>In Stock at {collegeName}</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F2D77E]/40 dark:bg-[#243E2C] border border-[#153E2C]/20 dark:border-[#F2D77E]/40 text-[#171A12] dark:text-[#F2D77E] text-[11px] font-semibold">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Waitlist at {collegeName}</span>
                </div>
              )}
            </div>

            {/* 2. Product title & 3. Product description */}
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171A12] dark:text-[#F3F2DE] tracking-tight leading-tight">
                {product.name}
              </h1>
              <p className="text-[13px] text-[#464E43] dark:text-[#C2CCC3] mt-1.5 leading-relaxed">
                {product.description}
              </p>
            </div>

            {/* 4. Admin Fixed Fair Price panel */}
            <div className="p-4 sm:p-5 rounded-[20px] bg-[#D9ECCD] dark:bg-[#243E2C] border border-[#153E2C]/15 dark:border-[#293B2D]">
              <span className="text-[10px] uppercase tracking-wider font-bold text-[#153E2C] dark:text-[#C2CCC3] block mb-1">
                Admin Fixed Fair Price
              </span>
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="text-3xl font-extrabold text-[#171A12] dark:text-[#F3F2DE] tracking-tight font-mono">
                  ₹{product.sell_price.toLocaleString('en-IN')}
                </span>
                <span className="text-sm text-[#464E43] dark:text-[#C2CCC3]/70 line-through">
                  ₹{estimatedOriginalPrice.toLocaleString('en-IN')}
                </span>
                <span className="text-[11px] font-bold text-[#171A12] bg-[#F2D77E] border border-[#171A12]/15 px-2.5 py-0.5 rounded-full">
                  Save {savings}%
                </span>
              </div>
              <p className="text-[11.5px] text-[#153E2C]/85 dark:text-[#C2CCC3] mt-1.5 leading-snug">
                Zero haggling. Pay via UPI or cash directly upon inspection on campus.
              </p>
            </div>

            {/* 5. Why the price is fixed — compact 2x2 quality assurance grid */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-baseline justify-between gap-2">
                <p
                  className="text-[13px] italic font-medium text-[#18803D] dark:text-[#F2D77E]"
                  style={{ fontFamily: 'Georgia, serif' }}
                >
                  Why the price is fixed
                </p>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#464E43] dark:text-[#C2CCC3]">
                  4-step check
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  {
                    step: '01',
                    title: 'Tested',
                    description: 'Functionality and physical condition checked before handover.',
                  },
                  {
                    step: '02',
                    title: 'Sanitized',
                    description: 'Cleaned and sanitized using the KampusMart process.',
                  },
                  {
                    step: '03',
                    title: 'Graded',
                    description: 'Categorized into condition grades A, B or C.',
                  },
                  {
                    step: '04',
                    title: 'Priced once',
                    description: 'One fixed price for everyone. No bargaining.',
                  },
                ].map((item, idx) => (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                    className="rounded-[14px] border border-[#153E2C]/15 dark:border-[#293B2D] hover:border-[#18803D]/50 dark:hover:border-[#C6DE40]/45 bg-[#D9ECCD]/45 dark:bg-[#15231B] p-3 transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-[11px] font-extrabold text-[#18803D] dark:text-[#C6DE40]">
                        {item.step}
                      </span>
                      <h3 className="text-[13px] font-bold text-[#171A12] dark:text-[#F3F2DE]">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-[11px] leading-snug text-[#464E43] dark:text-[#C2CCC3]">
                      {item.description}
                    </p>
                  </motion.div>
                ))}
              </div>

              {/* 6. A, B and C condition-grade indicators */}
              <div className="grid grid-cols-3 gap-2 pt-0.5">
                {[
                  { grade: 'A', label: 'Like new', title: 'Excellent condition with minimal signs of use.' },
                  { grade: 'B', label: 'Good', title: 'Fully functional with minor signs of wear.' },
                  { grade: 'C', label: 'Fair', title: 'Functional with noticeable signs of previous use.' },
                ].map((g) => (
                  <div
                    key={g.grade}
                    title={g.title}
                    className="flex items-center gap-2 rounded-[12px] border border-[#153E2C]/15 dark:border-[#293B2D] bg-[#F6F2E1]/70 dark:bg-[#15231B] px-2.5 py-2"
                  >
                    <span className="w-5 h-5 rounded-md bg-[#18803D] dark:bg-[#F2D77E] text-[#FCFBF7] dark:text-[#101A14] font-mono text-[10px] font-extrabold flex items-center justify-center shrink-0">
                      {g.grade}
                    </span>
                    <span className="text-[11px] font-semibold text-[#171A12] dark:text-[#F3F2DE] truncate">
                      {g.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 7. Campus Hero handover information */}
            <div className="space-y-1.5 text-[12px] text-[#464E43] dark:text-[#C2CCC3] pt-1">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#18803D] dark:text-[#C6DE40] shrink-0" />
                <span>Handover inside <strong className="text-[#171A12] dark:text-[#F3F2DE]">{collegeName}</strong> library or canteen.</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#18803D] dark:text-[#C6DE40] shrink-0" />
                <span>Supervised by student Campus Heroes.</span>
              </div>
            </div>

          </div>

          {/* 8. Request to Buy or Notify / Request Item button */}
          <div className="pt-3 border-t border-[#153E2C]/15 dark:border-[#293B2D]">
            {isAvailable ? (
              <button
                onClick={() => {
                  if (!user) {
                    navigate('/login');
                  } else {
                    setShowModal(true);
                  }
                }}
                className="w-full py-3.5 px-6 rounded-full bg-[#18803D] hover:bg-[#153E2C] dark:bg-[#C6DE40] dark:hover:bg-[#D7EF59] text-[#FCFBF7] dark:text-[#101A14] font-bold text-[14px] shadow-md hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Request to Buy (₹{product.sell_price})</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  if (!user) {
                    navigate('/login');
                  } else {
                    setShowModal(true);
                  }
                }}
                className="w-full py-3.5 px-6 rounded-full bg-[#F6F2E1] hover:bg-[#D9ECCD] dark:bg-[#243E2C] dark:hover:bg-[#293B2D] text-[#171A12] dark:text-[#F3F2DE] border border-[#153E2C]/20 dark:border-[#293B2D] font-semibold text-[14px] shadow-sm transition-all flex items-center justify-center gap-2"
              >
                <Clock className="w-4 h-4 text-[#18803D] dark:text-[#F2D77E]" />
                <span>Notify / Request Item</span>
              </button>
            )}

            {!user && (
              <p className="text-center text-[11px] text-[#464E43] dark:text-[#C2CCC3] mt-2">
                Student login required to coordinate verified on-campus delivery.
              </p>
            )}
          </div>

        </div>
      </motion.div>

      {/* Lightbox Fullscreen Modal */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>

          {galleryImages.length > 1 && (
            <>
              <button
                onClick={() => setActiveImageIndex((prev) => (prev > 0 ? prev - 1 : galleryImages.length - 1))}
                className="absolute left-4 p-3 rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                onClick={() => setActiveImageIndex((prev) => (prev < galleryImages.length - 1 ? prev + 1 : 0))}
                className="absolute right-4 p-3 rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div className="max-w-4xl max-h-[85vh] flex flex-col items-center">
            <img
              src={galleryImages[activeImageIndex] || DEFAULT_FALLBACK_IMAGE}
              alt="Enlarged preview"
              className="max-w-full max-h-[80vh] object-contain rounded-[20px]"
              onError={handleImageError}
            />
            <div className="text-white text-[12px] font-medium mt-3">
              Photo {activeImageIndex + 1} of {galleryImages.length} • {product.name}
            </div>
          </div>
        </div>
      )}

      {/* Buy Request Confirmation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#12160F] rounded-[28px] max-w-md w-full p-6 sm:p-8 shadow-2xl border border-[#C6DE41]/30 relative text-white">
            <h3 className="text-xl font-bold text-white mb-1 tracking-tight">
              {isAvailable ? 'Confirm Campus Purchase' : 'Request Item Availability'}
            </h3>
            
            <p className="text-[12px] text-zinc-400 mb-4 leading-relaxed tracking-tight">
              Your request will be linked to your verified account at <strong className="text-white">{user?.college.code}</strong>. A Campus Hero will coordinate delivery at your preferred spot.
            </p>

            {error && (
              <div className="p-3 mb-4 rounded-[16px] bg-rose-900/30 border border-rose-500/40 text-rose-300 text-[12px] font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleBuySubmit} className="space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-white mb-1">
                  Optional notes / Preferred meetup spot:
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. In canteen block after 1 PM or near main library"
                  className="w-full p-3 text-[13px] rounded-[16px] border border-white/20 bg-[#090B09] text-white focus:outline-none focus:border-[#C6DE41] resize-none"
                />
              </div>

              <div className="p-3.5 bg-[#181D14] rounded-[16px] text-[12px] space-y-1.5 border border-white/10">
                <div className="flex justify-between font-medium text-white">
                  <span>Product:</span>
                  <span className="font-semibold text-white truncate max-w-[200px]">{product.name}</span>
                </div>
                <div className="flex justify-between font-bold text-[#C6DE41] text-[13px] pt-1 border-t border-white/10">
                  <span>Pay on Handover:</span>
                  <span>₹{product.sell_price.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 rounded-full border border-white/20 text-zinc-400 hover:text-white font-medium text-[12px] transition-colors hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-full bg-[#C6DE41] hover:bg-[#D7EF59] text-[#090B09] font-bold text-[12px] shadow-[0_0_12px_rgba(198,222,65,0.3)] transition-all disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Confirm Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
