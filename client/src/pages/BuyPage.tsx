import { SmoothInput } from '../components/motion/SmoothInput';
import React, { useEffect, useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, Product, College } from '../services/api';
import { ProductCard } from '../components/ProductCard';
import { CatalogStudent } from '../components/CatalogStudent';
import ScrollReveal from "../components/motion/ScrollReveal";
import { Tilt3DCard } from "../components/ui/Tilt3DCard";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { motion } from "framer-motion";
import AnimatedLoadingSkeleton from '../components/ui/AnimatedLoadingSkeleton';
import "./marketplace/marketplace.css";
import {
  MapPin,
  Tag,
  Search,
  X,
  ArrowUpDown,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

const CATEGORY_FILTERS = [
  'All',
  'Scientific Calculators',
  'Drafters & Engineering Kits',
  'Lab Equipment',
  'Books & Academic',
  'Tech & Electronics',
  'Campus Audio & Gear'
];

export const BuyPage: React.FC = () => {

  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: true,
      smoothWheel: true,
      lerp: 0.085,
      wheelMultiplier: 0.9,
      anchors: true,
    });

    return () => lenis.destroy();
  }, []);

  const { user, selectedCollegeId, setSelectedCollegeId, resetToHomeCollege, isBrowsingOtherCollege } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Search & Filters State
  const initialCategory = searchParams.get('category') || 'All';
  const initialSearch = searchParams.get('search') || '';
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [onlyInStock, setOnlyInStock] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');

  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      try {
        const [collegesRes, productsRes] = await Promise.all([
          api.getColleges(),
          api.getProducts(selectedCollegeId || undefined),
        ]);
        setColleges(collegesRes);
        setProducts(productsRes.data);
      } catch (err) {
        console.error('Failed to load products:', err);
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, [selectedCollegeId, user]);

  // Sync search param if category changes
  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    if (cat === 'All') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', cat);
    }
    setSearchParams(searchParams);
  };

  const activeCollege = colleges.find((c) => c.id === selectedCollegeId) || (user ? user.college : colleges[0]);

  // Filtering & Sorting Logic
  const filteredProducts = useMemo(() => {
    let result = products.filter((p) => {
      // Category match
      if (selectedCategory !== 'All') {
        const lowerCat = selectedCategory.toLowerCase();
        const pCat = p.category.toLowerCase();
        if (!pCat.includes(lowerCat) && !lowerCat.includes(pCat)) {
          // Additional fuzzy category match for calculators & drafters
          if (lowerCat.includes('calc') && !pCat.includes('calc') && !p.name.toLowerCase().includes('casio') && !p.name.toLowerCase().includes('calculator')) {
            return false;
          }
          if (lowerCat.includes('draft') && !pCat.includes('draft') && !p.name.toLowerCase().includes('drafter')) {
            return false;
          }
        }
      }

      // In stock match
      if (onlyInStock && !p.is_available) {
        return false;
      }

      // Search match
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = p.name.toLowerCase().includes(q);
        const matchDesc = p.description.toLowerCase().includes(q);
        const matchCat = p.category.toLowerCase().includes(q);
        if (!matchName && !matchDesc && !matchCat) return false;
      }

      return true;
    });

    // Sorting
    if (sortBy === 'price_asc') {
      result = [...result].sort((a, b) => a.sell_price - b.sell_price);
    } else if (sortBy === 'price_desc') {
      result = [...result].sort((a, b) => b.sell_price - a.sell_price);
    }

    return result;
  }, [products, selectedCategory, onlyInStock, searchQuery, sortBy]);

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setOnlyInStock(false);
    setSortBy('featured');
    searchParams.delete('category');
    searchParams.delete('search');
    setSearchParams(searchParams);
  };

  const isFiltered = searchQuery !== '' || selectedCategory !== 'All' || onlyInStock || sortBy !== 'featured';

  return (
    <div className="cm-market cm-market-dots relative isolate min-h-screen w-full transition-colors duration-200">
      <div className="opacity-35 dark:opacity-45 pointer-events-none">

      </div>
      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-7">

        {/* Editorial Header */}
        <motion.header
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col lg:flex-row lg:items-end justify-between pb-6 border-b border-[var(--mk-border)] gap-5"
        >
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--mk-mint)] text-[#153E2C] dark:text-[#C6DE41] border border-[var(--mk-border)] text-[11px] font-bold tracking-wide uppercase">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--mk-emerald)]" />
                <span>Verified Campus Inventory</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--mk-paper)] text-[var(--mk-muted)] border border-[var(--mk-border)] text-[11px] font-medium">
                Physical quality inspected
              </span>
            </div>

            <h1 className="mk-display text-3xl sm:text-5xl font-extrabold text-[var(--mk-ink)]">
              Find your next college <em className="mk-serif-accent">essential.</em>
            </h1>

            <p className="text-[13px] sm:text-[14px] text-[var(--mk-muted)] leading-relaxed">
              Pre-loved academic gear inspected for campus handover at{' '}
              <strong className="text-[var(--mk-ink)] font-semibold">{activeCollege?.code || 'your college'}</strong>.
              {isBrowsingOtherCollege && user && (
                <span className="ml-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#171A12] bg-[#F2D77E] px-2.5 py-0.5 rounded-full border border-[#171A12]/20">
                  Browsing {activeCollege?.code} (Home: {user.college.code})
                </span>
              )}
            </p>
          </div>

          {/* Dynamic Campus Switcher */}
          <div className="flex items-center gap-2 shrink-0 self-start lg:self-end">
            <div className="mk-select-box flex items-center gap-2 px-3.5 py-2 rounded-full text-[12px] font-medium shadow-sm">
              <MapPin className="w-3.5 h-3.5 text-[var(--mk-emerald)] shrink-0" />
              <span className="text-[var(--mk-muted)]">Campus:</span>
              <select
                value={selectedCollegeId || (user ? user.college.id : colleges[0]?.id || '')}
                onChange={(e) => setSelectedCollegeId(e.target.value)}
                aria-label="Select campus"
                className="font-semibold focus:outline-none cursor-pointer"
              >
                {colleges.map((c) => (
                  <option key={c.id} value={c.id} className="bg-[var(--mk-paper)] text-[var(--mk-ink)]">
                    {c.code} {user && c.id === user.college.id ? '(Home Campus)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {isBrowsingOtherCollege && (
              <button
                onClick={resetToHomeCollege}
                className="px-3 py-2 rounded-full border border-[#171A12]/20 bg-[#F2D77E] hover:brightness-105 text-[#171A12] text-[12px] font-semibold transition-all flex items-center gap-1 shadow-sm"
                title="Return to your registered home campus catalog"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </motion.header>

        {/* Layered Search & Filter Container with Preserved Green Student Microinteraction */}
        <motion.div
          initial="hidden"
          animate="hidden"
          whileHover="peek"
          className="mk-toolbar relative space-y-4 p-4 sm:p-5 rounded-[26px]"
        >
          {/* Preserved Green Student Hide-and-Unhide Character */}
          <CatalogStudent />

          {/* Search Input & Sort Row */}
          <div className="relative z-10 flex flex-col sm:flex-row items-center gap-3">
            {/* Pill Search Input */}
            <div className="relative flex-grow w-full">
              <Search className="w-4 h-4 text-[var(--mk-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <SmoothInput
                type="text"
                placeholder="Search by product name, model (e.g. Casio fx-991, Drafter), category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="mk-input w-full pl-10 pr-10 py-2.5 rounded-full text-[13px]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--mk-muted)] hover:text-[var(--mk-ink)] p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Controls: In-Stock Toggle & Sort Dropdown */}
            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end shrink-0">
              <button
                onClick={() => setOnlyInStock(!onlyInStock)}
                className={`px-4 py-2 rounded-full text-[12px] font-bold border transition-all flex items-center gap-1.5 shrink-0 ${onlyInStock
                    ? 'bg-[var(--mk-pill-active-bg)] text-[var(--mk-pill-active-ink)] border-transparent shadow-sm'
                    : 'bg-[var(--mk-pill-bg)] text-[var(--mk-pill-ink)] border-[var(--mk-border)] hover:border-[var(--mk-emerald)]'
                  }`}
              >
                <CheckCircle2 className={`w-3.5 h-3.5 ${onlyInStock ? '' : 'text-[var(--mk-emerald)]'}`} />
                <span>In Stock Only</span>
              </button>

              <div className="mk-select-box flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12px] font-medium">
                <ArrowUpDown className="w-3.5 h-3.5 text-[var(--mk-emerald)] shrink-0" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  aria-label="Sort products"
                  className="font-medium focus:outline-none cursor-pointer"
                >
                  <option value="featured" className="bg-[var(--mk-paper)] text-[var(--mk-ink)]">Featured First</option>
                  <option value="price_asc" className="bg-[var(--mk-paper)] text-[var(--mk-ink)]">Price: Low to High</option>
                  <option value="price_desc" className="bg-[var(--mk-paper)] text-[var(--mk-ink)]">Price: High to Low</option>
                </select>
              </div>
            </div>
          </div>

          {/* Animated Category Pills Slider */}
          <div className="relative z-10 flex items-center gap-2 overflow-x-auto pb-1 pt-1 no-scrollbar">
            {CATEGORY_FILTERS.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => handleCategoryChange(cat)}
                  className={`relative px-3.5 py-1.5 rounded-full text-[12px] font-bold transition-colors shrink-0 ${isSelected
                      ? 'text-[var(--mk-pill-active-ink)]'
                      : 'bg-[var(--mk-pill-bg)] text-[var(--mk-pill-ink)] border border-[var(--mk-border)] hover:border-[var(--mk-emerald)]'
                    }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="buy-category-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[var(--mk-pill-active-bg)] shadow-sm -z-0"
                    />
                  )}
                  <span className="relative z-10">
                    {cat === 'All' ? 'All Items' : cat.split('&')[0].trim()}
                  </span>
                </button>
              );
            })}

            {isFiltered && (
              <button
                onClick={resetAllFilters}
                className="px-3 py-1.5 text-[12px] font-semibold text-[#171A12] bg-[#F2D77E] dark:bg-[#101A14] dark:text-[#F2D77E] hover:brightness-105 rounded-full transition-all flex items-center gap-1 shrink-0 ml-auto border border-[#171A12]/20 dark:border-[#232C27]"
              >
                <X className="w-3 h-3" />
                <span>Clear filters</span>
              </button>
            )}
          </div>

          {/* Results summary bar */}
          <div className="relative z-10 pt-2.5 border-t border-[#171A12]/15 dark:border-[#101A14]/20 flex items-center justify-between text-[11px] text-[#2F3B2E] dark:text-[#101A14]/85 font-medium tracking-tight gap-3 flex-wrap">
            <span>
              Showing <strong className="font-bold text-[#153E2C] dark:text-[#101A14]">{filteredProducts.length}</strong> verified items for{' '}
              <strong className="font-bold text-[#153E2C] dark:text-[#101A14]">{activeCollege?.code || 'Campus'}</strong>
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-[#153E2C] dark:text-[#101A14]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Admin-verified • Zero shipping fee
            </span>
          </div>
        </motion.div>

        {/* Products Grid */}
        {loading ? (

          <AnimatedLoadingSkeleton
            message="Finding the best gear on your campus..."
          />

        ) : filteredProducts.length === 0 ? (
          /* Empty State */
          <div className="mk-panel text-center py-14 px-5 rounded-[28px] border-dashed max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-full bg-[var(--mk-mint)] text-[var(--mk-emerald)] flex items-center justify-center mx-auto mb-4 border border-[var(--mk-border)]">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h3 className="mk-display text-[19px] font-bold text-[var(--mk-ink)] mb-1.5">
              No items match your filter
            </h3>
            <p className="text-[13px] text-[var(--mk-muted)] mb-6 leading-relaxed">
              {searchQuery
                ? `No products matching "${searchQuery}". Try a different keyword or reset filters.`
                : 'Be the first student on your campus to list this gear and help your batchmates.'}
            </p>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              {isFiltered && (
                <button
                  onClick={resetAllFilters}
                  className="mk-btn-secondary px-4 py-2.5 rounded-full text-[12px] font-semibold"
                >
                  Reset Filters
                </button>
              )}
              <Link
                to="/sell"
                className="mk-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-[12px] shadow-sm"
              >
                <Tag className="w-4 h-4" />
                <span>Sell Pre-Loved Gear</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredProducts.map((product, index) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 45, filter: "blur(6px)" }}
                whileInView={{
                  opacity: 1,
                  y: 0,
                  filter: "blur(0px)",
                }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  duration: 0.7,
                  delay: Math.min(index % 3, 2) * 0.1,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="h-full"
              >
                <Tilt3DCard>
                  <ProductCard
                    product={product}
                    userCollegeCode={activeCollege?.code}
                    variant="editorial"
                  />
                </Tilt3DCard>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
