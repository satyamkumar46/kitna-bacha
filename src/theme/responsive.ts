import { Dimensions, PixelRatio, useWindowDimensions } from 'react-native';

/**
 * Responsive sizing helpers.
 *
 * Designs were built against an iPhone 11 / X-class screen (375 x 812).
 * Every helper scales relative to that baseline, but the scale factor is
 * clamped so small phones (iPhone SE, compact Androids) shrink a little and
 * large phones / tablets / foldables grow only slightly instead of blowing up.
 */

const BASE_WIDTH = 375;
const BASE_HEIGHT = 812;

const window = Dimensions.get('window');
const SHORT_SIDE = Math.min(window.width, window.height);
const LONG_SIDE = Math.max(window.width, window.height);

/** Shortest side >= 600dp is the standard tablet breakpoint on both platforms. */
export const isTablet = SHORT_SIDE >= 600;
/** iPhone SE (1st gen), small Androids (< 360dp wide) or very short screens. */
export const isSmallDevice = SHORT_SIDE < 360 || LONG_SIDE < 700;

/** Max width for the main content column in portrait so tablets don't stretch layouts edge to edge. */
export const MAX_CONTENT_WIDTH = 560;
/** Wider content column when rotated to landscape. */
export const MAX_LANDSCAPE_CONTENT_WIDTH = 720;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

// Width/height used for scaling, clamped to sensible ranges.
const scaleWidth = clamp(SHORT_SIDE, 320, isTablet ? 480 : 430);
const scaleHeight = clamp(LONG_SIDE, 568, isTablet ? 1000 : 932);

const round = (n: number) => PixelRatio.roundToNearestPixel(n);

/** Linear scale by screen width. Use for widths, horizontal padding, icon boxes. */
export const scale = (size: number) => round((scaleWidth / BASE_WIDTH) * size);

/** Linear scale by screen height. Use sparingly for vertical spacing / hero heights. */
export const verticalScale = (size: number) =>
  round((scaleHeight / BASE_HEIGHT) * size);

/**
 * Moderate scale – only applies `factor` of the width scaling.
 * Best default for paddings, margins, radii and most dimensions.
 */
export const moderateScale = (size: number, factor = 0.5) =>
  round(size + ((scaleWidth / BASE_WIDTH) * size - size) * factor);

/** Font size scaling – gentler than moderateScale so text stays readable. */
export const fontScale = (size: number) => moderateScale(size, 0.4);

/** Short aliases. */
export const s = scale;
export const vs = verticalScale;
export const ms = moderateScale;
export const fs = fontScale;

/** Caps OS-level font scaling on dense UI text so layouts don't break at huge accessibility sizes. */
export const MAX_FONT_MULTIPLIER = 1.3;

/**
 * Live dimensions for layouts that must react to runtime size changes
 * (Android split screen, foldables, iPad multitasking).
 */
export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const shortSide = Math.min(width, height);
  const longSide = Math.max(width, height);
  const landscape = width > height;
  const maxContentWidth = landscape ? MAX_LANDSCAPE_CONTENT_WIDTH : MAX_CONTENT_WIDTH;
  return {
    width,
    height,
    isLandscape: landscape,
    isCompactHeight: height < 500,
    isTablet: shortSide >= 600,
    isSmallDevice: shortSide < 360 || longSide < 700,
    maxContentWidth,
    contentWidth: Math.min(width, maxContentWidth),
  };
}

