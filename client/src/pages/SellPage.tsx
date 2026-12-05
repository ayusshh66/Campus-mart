import { SmoothInput } from '../components/motion/SmoothInput';
import { Tilt3DCard } from '../components/ui/Tilt3DCard';
import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, Product } from '../services/api';
import AnimatedLoadingSkeleton from '../components/ui/AnimatedLoadingSkeleton';
import { toast } from 'sonner';
import { ImageUploader } from '../components/ImageUploader';
import { motion, AnimatePresence } from 'framer-motion';
import './marketplace/marketplace.css';
import {
  Tag,
  MapPin,
  Upload,
  CheckCircle,
  AlertCircle,
  Banknote,
  Check,
  X,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Search,
  Package,
  HelpCircle,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

interface QualityOption {
  label: string;
  description?: string;
  deduction: number;
}

interface QualityQuestion {
  id: string;
  question: string;
  options: QualityOption[];
}

const SellPageContent: React.FC = () => {
    const { user } = useAuth();
  const navigate = useNavigate();

  // Mode switcher: 'catalog' | 'custom'
  const [sellMode, setSellMode] = useState<'catalog' | 'custom'>('catalog');

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Catalogue Filtering State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Selected Product & Step-by-Step State
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [condition, setCondition] = useState<string>('Good');
  const [description, setDescription] = useState<string>('');
  
  // Image Upload State
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  
  // Quality Check Answers State
  const [qualityAnswers, setQualityAnswers] = useState<Record<string, QualityOption>>({});
  
  // Submission State
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submittedSuccess, setSubmittedSuccess] = useState<boolean>(false);
  const [submittedData, setSubmittedData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Custom Item Submission State
  const [customName, setCustomName] = useState<string>('');
  const [customCategory, setCustomCategory] = useState<string>('Books & Academic');
  const [customCondition, setCustomCondition] = useState<string>('Good');
  const [customDescription, setCustomDescription] = useState<string>('');
  const [customImages, setCustomImages] = useState<string[]>([]);
  const [customSubmitting, setCustomSubmitting] = useState<boolean>(false);
  const [customSubmittedSuccess, setCustomSubmittedSuccess] = useState<boolean>(false);
  const [customSubmittedData, setCustomSubmittedData] = useState<any>(null);
  const [customError, setCustomError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    const loadProducts = async () => {
      try {
        const res = await api.getProducts();
        setProducts(res.data);
      } catch (err: any) {
        setError('Failed to fetch catalog items.');
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, [user, navigate]);

  const SELL_CATEGORY_GROUPS = [
    'All',
    'Calculators',
    'Books',
    'Electronics',
    'Engineering & Lab',
  ] as const;

  const matchesCategoryGroup = (product: Product, group: string): boolean => {
    if (group === 'All') return true;
    const cat = product.category.toLowerCase();
    const name = product.name.toLowerCase();

    if (group === 'Calculators') {
      return cat.includes('calc') || name.includes('casio') || name.includes('calculator');
    }
    if (group === 'Books') {
      return cat.includes('book') || cat.includes('note') || cat.includes('academic');
    }
    if (group === 'Electronics') {
      return (
        cat.includes('electronic') ||
        cat.includes('tech') ||
        cat.includes('audio') ||
        cat.includes('gadget')
      );
    }
    if (group === 'Engineering & Lab') {
      return (
        cat.includes('draft') ||
        cat.includes('engineer') ||
        cat.includes('lab') ||
        cat.includes('kit') ||
        cat.includes('practical') ||
        cat.includes('tool') ||
        cat.includes('stationery') ||
        cat.includes('instrument')
      );
    }
    return true;
  };

  // Filtered products for Catalogue view
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCategory = matchesCategoryGroup(p, selectedCategory);
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  // Active product questions (with fallback if empty)
  const activeQuestions: QualityQuestion[] = useMemo(() => {
    if (!selectedProduct) return [];
    if (selectedProduct.quality_questions && selectedProduct.quality_questions.length > 0) {
      return selectedProduct.quality_questions;
    }
    const maxVal = selectedProduct.upto_buy_price || selectedProduct.buy_price * 1.25;
    return [
      {
        id: 'q_gen_condition',
        question: 'What is the physical condition of this item?',
        options: [
          { label: 'Flawless (Like New)', description: 'Pristine condition, zero signs of use', deduction: 0 },
          { label: 'Good Condition', description: 'Normal campus wear, fully intact and clean', deduction: Math.round(maxVal * 0.08) },
          { label: 'Average Condition', description: 'Noticeable surface scratches or scuffs', deduction: Math.round(maxVal * 0.22) },
        ],
      },
      {
        id: 'q_gen_functionality',
        question: 'Does the item function properly without issues?',
        options: [
          { label: '100% Fully Functional', description: 'All keys, switches, display, and features work', deduction: 0 },
          { label: 'Minor Functional Quirk', description: 'Slight button lag or cosmetic looseness', deduction: Math.round(maxVal * 0.15) },
        ],
      },
      {
        id: 'q_gen_accessories',
        question: 'Are all original covers, cables, or accessories included?',
        options: [
          { label: 'Original Accessories / Cover Included', description: 'Protective cover or original accessories present', deduction: 0 },
          { label: 'Item Only (No Accessories)', description: 'Accessories or protective cover not included', deduction: Math.round(maxVal * 0.08) },
        ],
      },
    ];
  }, [selectedProduct]);

  // Initialize questions when product is selected
  const handleSelectProduct = (prod: Product) => {
    if (!prod.is_buying_enabled) return;
    setSelectedProduct(prod);
    setCurrentStep(0);
    setDescription('');
    setImageUrls([]);
    setError(null);

    const initialAnswers: Record<string, QualityOption> = {};
    const questionsToUse = (prod.quality_questions && prod.quality_questions.length > 0)
      ? prod.quality_questions
      : [
          {
            id: 'q_gen_condition',
            question: 'What is the physical condition of this item?',
            options: [
              { label: 'Flawless (Like New)', description: 'Pristine condition, zero signs of use', deduction: 0 },
            ],
          },
        ];

    questionsToUse.forEach((q: QualityQuestion) => {
      if (q.options && q.options.length > 0) {
        initialAnswers[q.id] = q.options[0];
      }
    });
    setQualityAnswers(initialAnswers);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToCatalogue = () => {
    setSelectedProduct(null);
    setCurrentStep(0);
    setError(null);
  };

  // Pricing calculation
  const maxPrice = selectedProduct?.upto_buy_price || selectedProduct?.buy_price || 0;
  const totalDeductions = Object.values(qualityAnswers).reduce((sum, item) => sum + (item.deduction || 0), 0);
  const liveEstimatedPayout = Math.max(50, Math.round(maxPrice - totalDeductions));

  const handleAnswerSelect = (questionId: string, option: QualityOption) => {
    setQualityAnswers((prev) => ({
      ...prev,
      [questionId]: option,
    }));
  };

  // Total steps: Questions (0 to N-1), Image Upload (N), Final Payout & Review (N+1)
  const totalQuestionSteps = activeQuestions.length;
  const imageStepIndex = totalQuestionSteps;
  const finalReviewStepIndex = totalQuestionSteps + 1;
  const totalStepsCount = totalQuestionSteps + 2;

 const handleNextStep = () => {
  // Require at least one photo before valuation
  if (
    currentStep === imageStepIndex &&
    imageUrls.length === 0
  ) {
    toast.error('Photo required', {
      description:
        'Please upload at least one photo of your item before proceeding.',
      duration: 5000,
      closeButton: true,
      className: 'campus-admin-error-toast',
    });

    return;
  }

  if (currentStep < finalReviewStepIndex) {
    setCurrentStep((prev) => prev + 1);

    window.scrollTo({
      top: 120,
      behavior: 'smooth',
    });
  }
};

  const handlePreviousStep = () => {
    if (currentStep === 0) {
      handleBackToCatalogue();
    } else {
      setCurrentStep((prev) => prev - 1);
      window.scrollTo({ top: 120, behavior: 'smooth' });
    }
  };

  const handleSubmit = async () => {
  if (!selectedProduct) return;

  if (imageUrls.length === 0) {
    toast.error('Photo required', {
      description:
        'Upload at least one photo before submitting your sell request.',
      duration: 5000,
      closeButton: true,
      className: 'campus-admin-error-toast',
    });

    setCurrentStep(imageStepIndex);
    return;
  }

    setSubmitting(true);
    setError(null);

    try {
     const finalImages = imageUrls;

      const formattedQualityAnswers: Record<string, string> = {};
      Object.entries(qualityAnswers).forEach(([qid, opt]) => {
        formattedQualityAnswers[qid] = opt.label;
      });

      await api.submitSellRequest({
        product_id: selectedProduct.id,
        condition,
        description: description.trim() || undefined,
        images: finalImages,
        quality_answers: formattedQualityAnswers,
        estimated_price: liveEstimatedPayout,
      });

      setSubmittedData({
        productName: selectedProduct.name,
        estimatedPayout: liveEstimatedPayout,
        collegeCode: user?.college.code,
        imageCount: finalImages.length,
      });
      setSubmittedSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to submit sell request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError(null);

    if (!customName.trim()) {
      setCustomError('Please enter the item name.');
      return;
    }
    if (customDescription.trim().length < 5) {
      setCustomError('Please provide a brief description (at least 5 characters).');
      return;
    }
    if (customImages.length === 0) {
  const message =
    'Please upload at least one photo of your item.';

  setCustomError(message);

  toast.error('Photo required', {
    description: message,
    duration: 5000,
    closeButton: true,
    className: 'campus-admin-error-toast',
  });

  return;
}

    setCustomSubmitting(true);
    try {
      await api.submitCustomSellRequest({
        name: customName.trim(),
        category: customCategory,
        condition: customCondition,
        description: customDescription.trim(),
        images: customImages,
      });

      setCustomSubmittedData({
        name: customName.trim(),
        category: customCategory,
        condition: customCondition,
        priceStatus: 'Price will be determined by KampusMart after review.',
        collegeCode: user?.college.code,
        imageCount: customImages.length,
      });
      setCustomSubmittedSuccess(true);
    } catch (err: any) {
      setCustomError(err.message || 'Failed to submit custom listing.');
    } finally {
      setCustomSubmitting(false);
    }
  };

  // View: Success Screen for Catalogue Submission
  if (submittedSuccess) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center animate-fade-in">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mk-panel cm-market-grid max-w-lg mx-auto rounded-[28px] p-8 sm:p-12 shadow-xl"
        >
          <div className="w-16 h-16 rounded-full bg-[var(--mk-mint)] text-[var(--mk-emerald)] border border-[var(--mk-border)] flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8" />
          </div>
          <h2 className="mk-display text-2xl sm:text-3xl font-bold text-[var(--mk-ink)] mb-2">
            Sell Request Submitted!
          </h2>
          <p className="text-[13px] text-[var(--mk-muted)] leading-relaxed mb-6">
            Your request for <strong className="text-[var(--mk-ink)]">{submittedData?.productName}</strong> has been created.
            A {submittedData?.collegeCode} Campus Hero will verify your item during on-campus handover.
          </p>

          <div className="inline-flex flex-col items-center p-5 rounded-[20px] bg-[var(--mk-bg)] border border-[var(--mk-border)] mb-8 w-full max-w-xs mx-auto">
            <span className="text-[11px] uppercase font-bold tracking-wider text-[var(--mk-muted)]">Approximate Payout</span>
            <span className="mk-price-tag mk-mono-price text-3xl font-black mt-2 px-4 py-1.5 rounded-xl">
              ₹{submittedData?.estimatedPayout.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-[var(--mk-emerald)] font-semibold mt-2.5 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              Handover at {submittedData?.collegeCode} Campus
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/profile"
              className="mk-btn-primary px-6 py-3 rounded-full text-[13px] font-bold shadow-sm"
            >
              View in My Profile
            </Link>
            <button
              onClick={() => {
                setSubmittedSuccess(false);
                setSelectedProduct(null);
                setCurrentStep(0);
                setDescription('');
                setImageUrls([]);
              }}
              className="mk-btn-secondary px-6 py-3 rounded-full text-[13px] font-semibold"
            >
              Sell Another Item
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // View: Success Screen for Custom Item Submission
  if (customSubmittedSuccess) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center animate-fade-in">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mk-panel cm-market-grid max-w-lg mx-auto rounded-[28px] p-8 sm:p-12 shadow-xl"
        >
          <div className="w-16 h-16 rounded-full bg-[var(--mk-mint)] text-[var(--mk-emerald)] border border-[var(--mk-border)] flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8" />
          </div>
          <span className="text-[11px] uppercase tracking-wider font-bold px-3 py-1 rounded-full bg-[#F2D77E] text-[#171A12] border border-[#171A12]/20 inline-block mb-3">
            Pending Admin Review
          </span>
          <h2 className="mk-display text-2xl sm:text-3xl font-bold text-[var(--mk-ink)] mb-2">
            Custom Item Submitted!
          </h2>
          <p className="text-[13px] text-[var(--mk-muted)] leading-relaxed mb-6">
            Your submission for <strong className="text-[var(--mk-ink)]">{customSubmittedData?.name}</strong> has been received by our campus operations team.
          </p>

          <div className="inline-flex flex-col items-center p-5 rounded-[20px] bg-[var(--mk-bg)] border border-[var(--mk-border)] mb-8 w-full max-w-sm mx-auto space-y-2.5 text-left">
            <div className="flex items-center justify-between w-full text-[12px] text-[var(--mk-muted)] border-b border-[var(--mk-border)] pb-2">
              <span>Category:</span>
              <strong className="text-[var(--mk-ink)]">{customSubmittedData?.category}</strong>
            </div>
            <div className="flex items-center justify-between w-full text-[12px] text-[var(--mk-muted)] border-b border-[var(--mk-border)] pb-2">
              <span>Condition:</span>
              <strong className="text-[var(--mk-ink)]">{customSubmittedData?.condition}</strong>
            </div>
            <div className="flex items-center justify-between gap-2 w-full text-[12px] text-[var(--mk-muted)] border-b border-[var(--mk-border)] pb-2">
              <span>Payout Valuation:</span>
              <strong className="text-[var(--mk-emerald)] text-right font-bold">Price will be determined by KampusMart after review.</strong>
            </div>
            <div className="flex items-center justify-between w-full text-[12px] text-[var(--mk-muted)] pt-0.5">
              <span>Campus Handover:</span>
              <strong className="text-[var(--mk-ink)] flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[var(--mk-emerald)]" />
                {customSubmittedData?.collegeCode}
              </strong>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/profile"
              className="mk-btn-primary px-6 py-3 rounded-full text-[13px] font-bold shadow-sm"
            >
              Track in My Profile
            </Link>
            <button
              onClick={() => {
                setCustomSubmittedSuccess(false);
                setCustomName('');
                setCustomDescription('');
                setCustomImages([]);
                setCustomError(null);
              }}
              className="mk-btn-secondary px-6 py-3 rounded-full text-[13px] font-semibold"
            >
              Submit Another Item
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      
      {/* VIEW 1: CATALOGUE OR CUSTOM SELLING VIEW */}
      {!selectedProduct && (
        <div className="space-y-7">
          
          {/* Top Pill Mode Switcher */}
          <div className="flex p-1.5 bg-[var(--mk-paper)] border-[1.5px] border-[var(--mk-border)] rounded-full max-w-md shadow-sm">
            <button
              type="button"
              onClick={() => setSellMode('catalog')}
              className={`relative flex-1 py-2.5 px-4 rounded-full text-[12px] font-bold flex items-center justify-center gap-2 transition-colors ${
                sellMode === 'catalog'
                  ? 'text-[var(--mk-pill-active-ink)]'
                  : 'text-[var(--mk-muted)] hover:text-[var(--mk-ink)]'
              }`}
            >
              {sellMode === 'catalog' && (
                <motion.span
                  layoutId="sell-mode-pill"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-[var(--mk-pill-active-bg)] shadow-sm"
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                <Tag className="w-3.5 h-3.5" />
                <span>Catalog Gear</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold hidden sm:inline ${
                  sellMode === 'catalog' ? 'bg-[#F2D77E] text-[#171A12]' : 'bg-[var(--mk-warm)] text-[var(--mk-muted)]'
                }`}>Instant Quote</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSellMode('custom')}
              className={`relative flex-1 py-2.5 px-4 rounded-full text-[12px] font-bold flex items-center justify-center gap-2 transition-colors ${
                sellMode === 'custom'
                  ? 'text-[var(--mk-pill-active-ink)]'
                  : 'text-[var(--mk-muted)] hover:text-[var(--mk-ink)]'
              }`}
            >
              {sellMode === 'custom' && (
                <motion.span
                  layoutId="sell-mode-pill"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-[var(--mk-pill-active-bg)] shadow-sm"
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Custom Listing</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold hidden sm:inline ${
                  sellMode === 'custom' ? 'bg-[#F2D77E] text-[#171A12]' : 'bg-[var(--mk-warm)] text-[var(--mk-muted)]'
                }`}>Any Item</span>
              </span>
            </button>
          </div>

          {/* OPTION A: SELL ANY CUSTOM ITEM */}
          {sellMode === 'custom' && (
            <div className="max-w-2xl mx-auto space-y-7 animate-fade-in">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--mk-border)] pb-6">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--mk-mint)] text-[#153E2C] dark:text-[#C6DE41] border border-[var(--mk-border)] text-[11px] font-bold uppercase tracking-wider mb-2">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--mk-emerald)]" />
                    <span>Custom Campus Listing</span>
                  </div>
                  <h2 className="mk-display text-3xl sm:text-4xl font-extrabold text-[var(--mk-ink)]">
                    Sell any student <em className="mk-serif-accent">gear.</em>
                  </h2>
                  <p className="text-[13px] text-[var(--mk-muted)] mt-1.5 max-w-xl leading-relaxed">
                    Submit any second-hand textbook, scientific calculator, engineering tool, or dorm gear. Our team will review and publish it to the {user?.college?.code} marketplace.
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--mk-paper)] border border-[var(--mk-border)] text-[var(--mk-ink)] text-[12px] font-semibold shadow-sm shrink-0">
                  <MapPin className="w-3.5 h-3.5 text-[var(--mk-emerald)]" />
                  <span>{user?.college?.code}</span>
                </div>
              </div>

              <form onSubmit={handleCustomSubmit} className="mk-panel rounded-[28px] p-6 sm:p-8 space-y-6">
                {customError && (
                  <div className="p-4 rounded-[20px] bg-rose-500/10 border border-rose-500/35 text-rose-700 dark:text-rose-300 text-[12px] font-medium flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                      <span>{customError}</span>
                    </div>
                    <button type="button" onClick={() => setCustomError(null)} className="text-rose-500 hover:opacity-80">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Item Name */}
                <div>
                  <label className="block text-[12px] font-bold text-[var(--mk-ink)] mb-1.5 tracking-tight">
                    Item Name <span className="text-[var(--mk-emerald)]">*</span>
                  </label>
                  <SmoothInput
                    type="text"
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. Casio fx-991CW Calculator, Mini Drafter, Chemistry Lab Coat..."
                    className="mk-input w-full px-4 py-2.5 text-[13px] rounded-full"
                  />
                </div>

                {/* Category & Admin Valuation Notice */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[12px] font-bold text-[var(--mk-ink)] mb-1.5 tracking-tight">
                      Category <span className="text-[var(--mk-emerald)]">*</span>
                    </label>
                    <select
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      className="mk-input w-full px-4 py-2.5 text-[13px] rounded-full font-medium"
                    >
                      <option value="Books & Academic">Books & Academic</option>
                      <option value="Electronics & Tech">Electronics & Tech</option>
                      <option value="Engineering & Lab Tools">Engineering & Lab Tools</option>
                      <option value="Cycles & Mobility">Cycles & Mobility</option>
                      <option value="Hostel & Dorm Essentials">Hostel & Dorm Essentials</option>
                      <option value="Stationery & Instruments">Stationery & Instruments</option>
                      <option value="Other Essentials">Other Essentials</option>
                    </select>
                  </div>

                  <div className="cm-market-grid rounded-2xl border border-[var(--mk-border)] bg-[var(--mk-mint)]/55 p-3.5 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-[#F2D77E] text-[#171A12] border border-[#171A12]/20 flex items-center justify-center shrink-0 mt-0.5">
                      <Banknote className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--mk-emerald)]">
                        Admin-Determined Valuation
                      </span>
                      <p className="text-[12px] font-bold text-[var(--mk-ink)] mt-0.5">
                        Price will be determined by KampusMart after review.
                      </p>
                      <p className="text-[11px] text-[var(--mk-muted)] mt-0.5 leading-snug">
                        Our operations team reviews your photos, category, and condition to assign a fair guaranteed cash payout and campus listing price.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Condition Assessment */}
                <div>
                  <label className="block text-[12px] font-bold text-[var(--mk-ink)] mb-2 tracking-tight">
                    Condition Assessment <span className="text-[var(--mk-emerald)]">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { value: 'Like New', label: 'Like New', desc: 'Pristine, almost unused.' },
                      { value: 'Good', label: 'Good Condition', desc: 'Normal wear, 100% works.' },
                      { value: 'Used', label: 'Used / Fair', desc: 'Visible marks, functional.' },
                    ].map((c) => {
                      const active = customCondition === c.value;
                      return (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.985 }}
                          key={c.value}
                          onClick={() => setCustomCondition(c.value)}
                          className={`p-3.5 rounded-[20px] border text-left cursor-pointer transition-all ${
                            active
                              ? 'border-[var(--mk-emerald)] bg-[var(--mk-mint)]/75 shadow-sm'
                              : 'border-[var(--mk-border)] hover:border-[var(--mk-emerald)]/60 bg-[var(--mk-bg)]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className={`font-bold text-[13px] ${active ? 'text-[#153E2C] dark:text-[#C6DE41]' : 'text-[var(--mk-ink)]'}`}>{c.label}</span>
                            <div
                              className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                active
                                  ? 'border-[var(--mk-emerald)] bg-[var(--mk-emerald)]'
                                  : 'border-[var(--mk-muted)]/40'
                              }`}
                            >
                              {active && <div className="w-1.5 h-1.5 bg-[var(--mk-accent-ink)] rounded-full" />}
                            </div>
                          </div>
                          <p className="text-[11px] text-[var(--mk-muted)]">{c.desc}</p>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-[12px] font-bold text-[var(--mk-ink)] mb-1.5 tracking-tight">
                    Item Description <span className="text-[var(--mk-emerald)]">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={customDescription}
                    onChange={(e) => setCustomDescription(e.target.value)}
                    placeholder="e.g. Bought last semester for IT branch. Clean, all original parts present."
                    className="mk-input w-full p-3.5 text-[13px] rounded-[20px] resize-none"
                  />
                </div>

                {/* Multi-Image Uploader */}
                <ImageUploader
                  images={customImages}
                  onChange={setCustomImages}
                  maxImages={5}
                  minImages={1}
                  label="Photos of Item (1 to 5 photos) *"
                  helperText="Upload real photos. Click the star on any image to set it as the primary cover photo."
                />

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={customSubmitting}
                  className="mk-btn-primary w-full py-4 px-6 rounded-full font-bold text-[14px] shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{customSubmitting ? 'Submitting Item for Review...' : 'Submit Custom Item for Listing'}</span>
                </button>
              </form>
            </div>
          )}

          {/* OPTION B: CATALOGUE WE ARE BUYING VIEW */}
          {sellMode === 'catalog' && (
            <div className="space-y-7 animate-fade-in">
              {/* Editorial Header Banner */}
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--mk-border)] pb-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--mk-mint)] text-[#153E2C] dark:text-[#C6DE41] border border-[var(--mk-border)] text-[11px] font-bold uppercase tracking-wider">
                    <ShieldCheck className="w-3.5 h-3.5 text-[var(--mk-emerald)]" />
                    <span>Instant Valuation Catalog</span>
                  </div>
                  <h1 className="mk-display text-3xl sm:text-5xl font-extrabold text-[var(--mk-ink)]">
                    Done with it? Someone else <em className="mk-serif-accent">needs it.</em>
                  </h1>
                  <p className="text-[13px] sm:text-[14px] text-[var(--mk-muted)] max-w-xl leading-relaxed">
                    Select the item you want to sell from our official campus inventory.
                    Answer a quick diagnostic questionnaire to receive your guaranteed cashout quote.
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[var(--mk-paper)] border border-[var(--mk-border)] text-[var(--mk-ink)] text-[12px] font-semibold shadow-sm shrink-0 self-start md:self-end">
                  <MapPin className="w-3.5 h-3.5 text-[var(--mk-emerald)]" />
                  <span>Selling at {user?.college?.code}</span>
                </div>
              </div>

              {/* Search & Category Filter Strip */}
              <div className="mk-toolbar rounded-[24px] p-4 sm:p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5 lg:gap-4">
                {/* Expanded Search Bar (40-50% desktop width, full width on tablet/mobile) */}
                <div className="relative w-full lg:w-[44%] lg:min-w-[300px] lg:shrink-0">
                  <Search className="w-4 h-4 text-[var(--mk-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <SmoothInput
                    type="text"
                    placeholder="Search items we are buying (e.g. Casio, Drafter, Books)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="mk-input w-full pl-10 pr-9 py-2.5 text-[13px] rounded-full"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--mk-muted)] hover:text-[var(--mk-ink)]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Five Grouped Category Pills */}
                <div className="flex-1 flex flex-wrap lg:flex-nowrap items-center justify-start lg:justify-end gap-2">
                  {SELL_CATEGORY_GROUPS.map((cat) => {
                    const isSelected = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`relative px-3.5 py-2 rounded-full text-[12px] font-bold whitespace-nowrap transition-colors shrink-0 ${
                          isSelected
                            ? 'text-[var(--mk-pill-active-ink)]'
                            : 'bg-[var(--mk-pill-bg)] border border-[var(--mk-border)] text-[var(--mk-pill-ink)] hover:border-[var(--mk-emerald)]'
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="sell-category-pill"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            className="absolute inset-0 rounded-full bg-[var(--mk-pill-active-bg)] shadow-sm"
                          />
                        )}
                        <span className="relative z-10">{cat}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Catalogue Grid (Preserved Tilt3DCard Hover Animations) */}
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                  <AnimatedLoadingSkeleton
  message="Preparing the campus selling catalog..."
/>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="mk-panel rounded-[28px] p-12 text-center border-dashed">
                  <Package className="w-12 h-12 text-[var(--mk-muted)] mx-auto mb-3" />
                  <h3 className="mk-display font-bold text-[var(--mk-ink)] text-lg">No catalog items found</h3>
                  <p className="text-[12px] text-[var(--mk-muted)] mt-1">
                    Try searching for another keyword or submit it as a custom listing below.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                  {filteredProducts.map((p) => {
                    const maxVal = p.upto_buy_price || p.buy_price;

                    return (
                      <Tilt3DCard key={p.id}>
                        <div
                          onClick={() => p.is_buying_enabled && handleSelectProduct(p)}
                          className={`mk-card h-full rounded-[24px] p-3 sm:p-3.5 transition-all flex flex-row sm:flex-col justify-between gap-3.5 sm:gap-3 group ${
                            p.is_buying_enabled
                              ? 'cursor-pointer hover:-translate-y-1'
                              : 'opacity-65'
                          }`}
                        >
                          {/* Polaroid-inspired Inner Image */}
                          <div className="relative w-28 sm:w-full aspect-square sm:aspect-[4/3] shrink-0 rounded-[16px] mk-photo-frame overflow-hidden">
                            <img
                              src={p.image_url}
                              alt={p.name}
                              className={`w-full h-full object-cover transition-transform duration-500 ease-out ${
                                p.is_buying_enabled ? 'group-hover:scale-105' : ''
                              }`}
                            />
                            <div className="hidden sm:block absolute top-2.5 left-2.5">
                              <span className="px-2.5 py-1 rounded-full bg-[#FCFBF7]/95 dark:bg-[#101A14]/95 text-[#153E2C] dark:text-[#F3F5EA] border border-[var(--mk-border)] text-[10px] font-bold uppercase tracking-wide shadow-sm">
                                {p.category}
                              </span>
                            </div>
                            <div className="hidden sm:block absolute top-2.5 right-2.5">
                              {p.is_buying_enabled ? (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#D8EBCD] dark:bg-[#15211A]/95 text-[#153E2C] dark:text-[#C6DE41] border border-[#18803D]/25 dark:border-[#C6DE41]/45 text-[10px] font-bold shadow-sm flex items-center gap-1">
                                  <Check className="w-3 h-3 stroke-[3]" /> Buying
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#EAE5D6] dark:bg-[#101A14]/95 text-[#464E43] dark:text-[#AEB8AF] border border-transparent dark:border-[#232C27] text-[10px] font-semibold">
                                  Quota Full
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Content Area */}
                          <div className="flex flex-col flex-grow justify-between gap-2.5 min-w-0 py-0.5 sm:px-0.5">
                            <div>
                              <span className="sm:hidden text-[10px] font-bold uppercase tracking-wider text-[var(--mk-card-muted)] block mb-0.5">
                                {p.category}
                              </span>
                              <h3 className="mk-display text-[15px] sm:text-[16px] font-bold text-[var(--mk-card-ink)] transition-colors line-clamp-1">
                                {p.name}
                              </h3>
                              <p className="text-[12px] text-[var(--mk-card-muted)] line-clamp-2 mt-0.5 leading-relaxed">
                                {p.description}
                              </p>
                            </div>

                            {/* Price & Action */}
                            <div className="pt-2.5 border-t border-[#171A12]/10 dark:border-[#26352B] flex items-center justify-between gap-2">
                              <div>
                                <span className="text-[10px] uppercase font-bold text-[var(--mk-card-muted)] block tracking-wider">
                                  Get Up To
                                </span>
                                <span className="mk-price-tag mk-mono-price inline-block mt-0.5 px-2 py-0.5 rounded-lg text-[15px] sm:text-[17px] font-bold leading-tight">
                                  ₹{maxVal.toLocaleString('en-IN')}
                                </span>
                              </div>

                              {p.is_buying_enabled ? (
                                <button
                                  type="button"
                                  className="px-3.5 py-1.5 rounded-full bg-[#153E2C] hover:bg-[#18803D] text-[#FCFBF7] dark:bg-[#C6DE41] dark:hover:bg-[#D6F04A] dark:text-[#101A14] text-[12px] font-bold shadow-sm transition-all flex items-center gap-1 shrink-0"
                                >
                                  <span>Sell This</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <span className="text-[11px] text-[var(--mk-card-muted)] font-semibold px-3 py-1 rounded-full bg-[#EAE5D6] dark:bg-[#101A14] border border-transparent dark:border-[#232C27]">
                                  Full
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </Tilt3DCard>
                    );
                  })}
                </div>
              )}

              {/* Custom Item Promo Strip */}
              <div className="mk-panel rounded-[26px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[var(--mk-mint)] text-[var(--mk-emerald)] border border-[var(--mk-border)] flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[13px] font-bold text-[var(--mk-ink)] block tracking-tight">Selling something not listed here?</span>
                    <span className="text-[12px] text-[var(--mk-muted)] tracking-tight">Submit any second-hand book, tool, or electronics kit as a custom listing!</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSellMode('custom')}
                  className="mk-btn-secondary px-4 py-2 rounded-full text-[12px] font-bold shrink-0 flex items-center gap-1.5"
                >
                  <span>Sell Custom Item</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--mk-emerald)]" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: STEP-BY-STEP QUESTIONNAIRE */}
      {selectedProduct && (
        <div className="max-w-2xl mx-auto space-y-6">
          
          {/* Top Bar with Back Button */}
          <div className="flex items-center justify-between">
            <button
              onClick={handleBackToCatalogue}
              className="mk-btn-secondary inline-flex items-center gap-1.5 text-[12px] font-semibold px-3.5 py-1.5 rounded-full"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Catalog</span>
            </button>

            <span className="mk-mono-price text-[12px] text-[var(--mk-muted)] font-bold">
              Step {currentStep + 1} / {totalStepsCount}
            </span>
          </div>

          {/* Selected Item Mini-Banner */}
          <div className="mk-panel p-4 rounded-[24px] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={selectedProduct.image_url}
                alt={selectedProduct.name}
                className="w-12 h-12 rounded-[14px] object-cover border border-[var(--mk-border)] shrink-0"
              />
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-[var(--mk-emerald)] uppercase tracking-wider block">
                  {selectedProduct.category}
                </span>
                <h2 className="mk-display text-[15px] font-bold text-[var(--mk-ink)] truncate">
                  {selectedProduct.name}
                </h2>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="text-[10px] uppercase font-bold text-[var(--mk-muted)] block">Maximum Value</span>
              <span className="mk-price-tag mk-mono-price inline-block mt-0.5 px-2.5 py-0.5 rounded-lg text-sm font-bold">
                Up to ₹{maxPrice.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Step Progress Bar */}
          <div className="w-full bg-[var(--mk-warm)] h-2 rounded-full overflow-hidden border border-[var(--mk-border)]">
            <div
              className="bg-[var(--mk-emerald)] h-full transition-all duration-300 rounded-full"
              style={{ width: `${((currentStep + 1) / totalStepsCount) * 100}%` }}
            />
          </div>

          {error && (
            <div className="p-4 rounded-[20px] bg-rose-500/10 border border-rose-500/35 text-rose-700 dark:text-rose-300 text-[12px] font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* PHASE A: SEQUENTIAL QUESTIONS */}
            {currentStep < totalQuestionSteps && (
              <motion.div
                key={`step-${currentStep}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="mk-panel rounded-[28px] p-6 sm:p-8 space-y-6"
              >
                {(() => {
                  const q = activeQuestions[currentStep];
                  const currentAnswer = qualityAnswers[q.id];

                  return (
                    <>
                      <div>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--mk-mint)] text-[#153E2C] dark:text-[#C6DE41] text-[11px] font-bold uppercase tracking-wider mb-2 border border-[var(--mk-border)]">
                          <HelpCircle className="w-3.5 h-3.5 text-[var(--mk-emerald)]" />
                          <span>Question {currentStep + 1} of {totalQuestionSteps}</span>
                        </div>
                        <h3 className="mk-display text-xl sm:text-2xl font-bold text-[var(--mk-ink)]">
                          {q.question}
                        </h3>
                        <p className="text-[12px] text-[var(--mk-muted)] mt-1">
                          Select the option that best reflects the condition of your item.
                        </p>
                      </div>

                      {/* Option Cards */}
                      <div className="space-y-3 pt-1">
                        {q.options.map((opt, oIdx) => {
                          const isSelected = currentAnswer?.label === opt.label;

                          return (
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.99 }}
                              key={oIdx}
                              onClick={() => handleAnswerSelect(q.id, opt)}
                              className={`w-full p-4 rounded-[20px] border text-left transition-all flex items-start gap-3.5 ${
                                isSelected
                                  ? 'bg-[var(--mk-mint)]/80 border-[var(--mk-emerald)] shadow-sm'
                                  : 'bg-[var(--mk-bg)] border-[var(--mk-border)] text-[var(--mk-ink)] hover:border-[var(--mk-emerald)]/60'
                              }`}
                            >
                              <div className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                                isSelected
                                  ? 'border-[var(--mk-emerald)] bg-[var(--mk-emerald)]'
                                  : 'border-[var(--mk-muted)]/40 bg-transparent'
                              }`}>
                                {isSelected && (
                                  <div className="w-2 h-2 rounded-full bg-[var(--mk-accent-ink)]" />
                                )}
                              </div>

                              <div className="flex-grow min-w-0">
                                <span className={`block text-[14px] font-bold tracking-tight ${isSelected ? 'text-[#153E2C] dark:text-[#C6DE41]' : 'text-[var(--mk-ink)]'}`}>
                                  {opt.label}
                                </span>
                                {opt.description && (
                                  <span className="block text-[12px] text-[var(--mk-muted)] mt-0.5 leading-snug">
                                    {opt.description}
                                  </span>
                                )}
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>

                      {/* Overall Condition Preset on First Question */}
                      {currentStep === 0 && (
                        <div className="pt-4 border-t border-[var(--mk-border)]">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--mk-muted)] mb-2">
                            Overall Item Grade
                          </label>
                          <div className="grid grid-cols-3 gap-2.5">
                            {[
                              { grade: 'Like New', desc: 'Flawless' },
                              { grade: 'Good', desc: 'Regular wear' },
                              { grade: 'Used', desc: 'Heavy marks' },
                            ].map((item) => (
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.97 }}
                                key={item.grade}
                                onClick={() => setCondition(item.grade)}
                                className={`p-2.5 rounded-[16px] border text-center transition-all ${
                                  condition === item.grade
                                    ? 'border-[var(--mk-emerald)] bg-[var(--mk-mint)]/80 text-[#153E2C] dark:text-[#C6DE41] font-bold shadow-sm'
                                    : 'border-[var(--mk-border)] bg-[var(--mk-bg)] text-[var(--mk-muted)] hover:text-[var(--mk-ink)]'
                                }`}
                              >
                                <span className="block text-[12px] font-bold">{item.grade}</span>
                                <span className="block text-[10px] opacity-80 mt-0.5">{item.desc}</span>
                              </motion.button>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* Navigation Footer */}
                <div className="pt-4 border-t border-[var(--mk-border)] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handlePreviousStep}
                    className="mk-btn-secondary px-4 py-2.5 rounded-full font-semibold text-[12px] flex items-center gap-1.5"
                  >
                    <ChevronRight className="w-3.5 h-3.5 rotate-180" />
                    <span>{currentStep === 0 ? 'Back to Catalog' : 'Previous'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="mk-btn-primary px-6 py-2.5 rounded-full font-bold text-[12px] shadow-sm flex items-center gap-1.5"
                  >
                    <span>Next Question</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* PHASE B: IMAGE UPLOAD STEP */}
            {currentStep === imageStepIndex && (
              <motion.div
                key="step-images"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="mk-panel rounded-[28px] p-6 sm:p-8 space-y-6"
              >
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--mk-mint)] text-[#153E2C] dark:text-[#C6DE41] text-[11px] font-bold uppercase tracking-wider mb-2 border border-[var(--mk-border)]">
                    <Upload className="w-3.5 h-3.5 text-[var(--mk-emerald)]" />
                    <span>Step {imageStepIndex + 1}: Photos</span>
                  </div>
                  <h3 className="mk-display text-xl sm:text-2xl font-bold text-[var(--mk-ink)]">
                    Upload Photos of Your Item
                  </h3>
                  <p className="text-[12px] text-[var(--mk-muted)] mt-1">
                    Upload 1–5 clear photos (front, back, screen, or accessories) so our Campus Hero can quickly approve your request.
                  </p>
                </div>

                {/* ImageUploader */}
                <ImageUploader
                  images={imageUrls}
                  onChange={setImageUrls}
                  maxImages={5}
                  minImages={1}
                  label="Photos of Your Item (1 to 5 images)"
                  helperText="Upload 1 to 5 clear photos. Click the star on any photo to set it as the primary cover photo."
                />

                {/* Optional Notes */}
                <div className="pt-2">
                  <label className="block text-[12px] font-bold text-[var(--mk-ink)] mb-1.5 tracking-tight">
                    Additional Details / Notes (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Bought for 2nd semester, includes manual, lightly used."
                    className="mk-input w-full p-3.5 text-[13px] rounded-[20px] resize-none"
                  />
                </div>

                {/* Navigation Footer */}
                <div className="pt-4 border-t border-[var(--mk-border)] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handlePreviousStep}
                    className="mk-btn-secondary px-4 py-2.5 rounded-full font-semibold text-[12px] flex items-center gap-1.5"
                  >
                    <ChevronRight className="w-3.5 h-3.5 rotate-180" />
                    <span>Previous</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="mk-btn-primary px-6 py-2.5 rounded-full font-bold text-[12px] shadow-sm flex items-center gap-1.5"
                  >
                    <span>View Valuation</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* PHASE C: FINAL PAYOUT & SUBMIT */}
            {currentStep === finalReviewStepIndex && (
              <motion.div
                key="step-valuation"
                initial={{ opacity: 0, scale: 0.97, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-6"
              >
                {/* Prominent Valuation Card with Blueprint Grid */}
                <div className="mk-panel cm-market-grid rounded-[28px] p-6 sm:p-8 text-center space-y-3 border-[var(--mk-emerald)]">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--mk-mint)] text-[#153E2C] dark:text-[#C6DE41] border border-[var(--mk-border)] text-[11px] font-bold uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--mk-emerald)]" />
                    <span>Estimated Cashout Payout</span>
                  </span>

                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.1 }}
                    className="py-2"
                  >
                    <span className="mk-price-tag mk-mono-price inline-block px-5 py-2 rounded-2xl text-4xl sm:text-5xl font-black">
                      ₹{liveEstimatedPayout.toLocaleString('en-IN')}
                    </span>
                    <span className="block text-[12px] text-[var(--mk-muted)] font-medium mt-2.5">
                      Instant cash or UPI transfer upon on-campus inspection
                    </span>
                  </motion.div>

                  <p className="text-[12px] text-[var(--mk-muted)] max-w-md mx-auto leading-relaxed">
                    Calculated based on your verified responses. Zero hidden deductions.
                  </p>
                </div>

                {/* Condition Summary Checklist Card */}
                <div className="mk-panel rounded-[28px] p-6 sm:p-8 space-y-4">
                  <h4 className="text-[12px] font-bold uppercase tracking-wider text-[var(--mk-ink)]">
                    Condition Summary
                  </h4>

                  <div className="divide-y divide-[var(--mk-border)]">
                    {activeQuestions.map((q) => {
                      const ans = qualityAnswers[q.id];
                      return (
                        <div key={q.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between text-[12px] gap-1">
                          <span className="text-[var(--mk-muted)] font-normal">{q.question}</span>
                          <span className="font-bold text-[var(--mk-ink)] flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[var(--mk-emerald)]" />
                            {ans?.label || 'Not specified'}
                          </span>
                        </div>
                      );
                    })}
                    <div className="py-3 flex items-center justify-between text-[12px]">
                      <span className="text-[var(--mk-muted)] font-normal">Overall Grade</span>
                      <span className="font-bold text-[var(--mk-ink)]">{condition}</span>
                    </div>
                    <div className="py-3 flex items-center justify-between text-[12px]">
                      <span className="text-[var(--mk-muted)] font-normal">Photos Attached</span>
                      <span className="font-bold text-[var(--mk-ink)]">
                        {imageUrls.length} photo{imageUrls.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>

                  {/* Handover Details */}
                  <div className="p-4 rounded-[20px] bg-[var(--mk-mint)]/55 border border-[var(--mk-border)] flex items-center gap-3 text-[12px]">
                    <MapPin className="w-4 h-4 text-[var(--mk-emerald)] shrink-0" />
                    <div>
                      <span className="font-bold text-[var(--mk-ink)] block">Campus Handover Guarantee</span>
                      <span className="text-[11px] text-[var(--mk-muted)]">
                        Physical inspection and payment take place on {user?.college?.code} campus.
                      </span>
                    </div>
                  </div>

                  {/* Navigation & Submit CTA */}
                  <div className="pt-4 border-t border-[var(--mk-border)] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handlePreviousStep}
                      className="mk-btn-secondary px-4 py-3 rounded-full font-semibold text-[12px] flex items-center gap-1.5"
                    >
                      <ChevronRight className="w-3.5 h-3.5 rotate-180" />
                      <span>Back</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={submitting}
                      className="mk-btn-primary flex-grow py-3.5 px-6 rounded-full font-bold text-[13px] shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <Banknote className="w-4 h-4" />
                      <span>
                        {submitting ? 'Submitting Request...' : `Submit Sell Request (Get ₹${liveEstimatedPayout})`}
                      </span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      )}
    </div>
  );
};
export const SellPage: React.FC = () => {
  return (
    <div className="cm-market cm-market-dots relative isolate min-h-screen transition-colors duration-200">
      <div className="opacity-35 dark:opacity-45 pointer-events-none">
      </div>

      <SellPageContent />
    </div>
  );
};
