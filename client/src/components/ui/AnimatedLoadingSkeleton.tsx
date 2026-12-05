
import { BrandName } from '../BrandName';

interface AnimatedLoadingSkeletonProps {
  fullScreen?: boolean;
  message?: string;
}

export default function AnimatedLoadingSkeleton({
  fullScreen = true,
  message = 'Finding your next college essential...',
}: AnimatedLoadingSkeletonProps) {
  return (
    <div
      className={`cm-loading ${
        fullScreen ? 'cm-loading--screen' : ''
      }`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="cm-loading-content">

        <div className="cm-loading-brand">
          <BrandName />
          <span />
        </div>

        <p className="cm-loading-message">
          {message}
        </p>

        <div
          className="cm-loading-grid"
          aria-hidden="true"
        >
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="cm-loading-card"
            >
              <div className="cm-loading-image" />
              <div className="cm-loading-line long" />
              <div className="cm-loading-line short" />

              <div className="cm-loading-card-bottom">
                <div className="cm-loading-price" />
                <div className="cm-loading-button" />
              </div>
            </div>
          ))}

          <div className="cm-loading-scanner">
            <svg
              viewBox="0 0 24 24"
              width="30"
              height="30"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="10" cy="10" r="6.5" />
              <path d="m15 15 6 6" />
            </svg>
          </div>
        </div>

        <div className="cm-loading-status">
          <span />
          Loading KampusMart
        </div>

      </div>
    </div>
  );
}
