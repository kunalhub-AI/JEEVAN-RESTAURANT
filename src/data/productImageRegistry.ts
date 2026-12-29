import rawManifest from "./verifiedWebpManifest.json";

export type ImageMatchStatus = "verified" | "missing";

export interface ProductImageRecord {
  productCode: string;
  itemId: string;
  categoryId: string;
  en: string;
  mr: string;
  priceDisplay: string;
  slug: string;
  expectedFilename: string;
  targetImageUrl: string;
  imageUrl: string | null;
  matchStatus: ImageMatchStatus;
  missingImage: boolean;
  sha256: string | null;
  width: number | null;
  height: number | null;
}

interface ManifestFileShape {
  products: Array<{
    productCode: string;
    itemId: string;
    categoryId: string;
    en: string;
    mr: string;
    priceDisplay: string;
    slug: string;
    expectedFilename: string;
    targetImageUrl: string;
    imageUrl: string | null;
    verifiedValid: boolean;
    sha256: string | null;
    width: number | null;
    height: number | null;
  }>;
}

const manifest = rawManifest as ManifestFileShape;

export const PRODUCT_IMAGE_REGISTRY: ProductImageRecord[] = manifest.products.map(
  (p) => ({
    productCode: p.productCode,
    itemId: p.itemId,
    categoryId: p.categoryId,
    en: p.en,
    mr: p.mr,
    priceDisplay: p.priceDisplay,
    slug: p.slug,
    expectedFilename: p.expectedFilename,
    targetImageUrl: p.targetImageUrl,
    imageUrl: p.verifiedValid ? p.imageUrl : null,
    matchStatus: p.verifiedValid ? "verified" : "missing",
    missingImage: !p.verifiedValid,
    sha256: p.sha256,
    width: p.width,
    height: p.height,
  })
);

const BY_ITEM_ID = new Map<string, ProductImageRecord>(
  PRODUCT_IMAGE_REGISTRY.map((rec) => [rec.itemId, rec])
);

export function getProductRegistryRecord(
  itemId: string
): ProductImageRecord | undefined {
  return BY_ITEM_ID.get(itemId);
}
