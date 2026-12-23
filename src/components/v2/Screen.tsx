import type { ImageAsset, Product } from "@/content/products/types";
import styles from "./ControlRoom.module.css";

/** A poster taken from an approved recording; contained in the matte, never cropped. */
export function Poster({
  image,
  className,
  eager = false,
  alt = "",
  sizes = "100vw",
  onError,
}: {
  image: ImageAsset;
  className?: string;
  eager?: boolean;
  alt?: string;
  /** Display width hint; with a small rendition the browser picks the lighter file. */
  sizes?: string;
  onError?: () => void;
}) {
  const s = image.small;
  const set = (small: string | undefined, full: string | undefined) =>
    full ? (s && small ? `${small} ${s.width}w, ${full} ${image.width}w` : full) : undefined;
  const avif = set(s?.avif, image.avif);
  const webp = set(s?.webp, image.webp);
  const jpg = s ? `${s.src} ${s.width}w, ${image.src} ${image.width}w` : undefined;
  return (
    <picture className={className}>
      {avif ? <source type="image/avif" srcSet={avif} sizes={s ? sizes : undefined} /> : null}
      {webp ? <source type="image/webp" srcSet={webp} sizes={s ? sizes : undefined} /> : null}
      <img
        srcSet={jpg}
        sizes={s ? sizes : undefined}
        // A 404 can land before hydration attaches onError: check once on mount.
        ref={(img) => {
          if (img && onError && img.complete && img.naturalWidth === 0) queueMicrotask(onError);
        }}
        className={styles.posterImg}
        src={image.src}
        width={image.width}
        height={image.height}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onError={onError}
      />
    </picture>
  );
}

/**
 * Designed fallback (CSS, not a simulated interface): the product's name on a
 * neutral matte. "Preview unavailable" when there is no usable image; "Text
 * only" for anonymised entries, which never show a screen.
 */
export function Slate({ product, unavailable }: { product: Product; unavailable: boolean }) {
  return (
    <span className={styles.slate} data-slate="">
      <span className={styles.slateName}>{product.name}</span>
      <span className={styles.slateNote}>{product.anonymous ? "Text only · client not named" : unavailable ? "Preview unavailable" : ""}</span>
    </span>
  );
}
