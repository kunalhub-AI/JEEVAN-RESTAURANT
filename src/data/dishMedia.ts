import type { MenuItem, MenuCategory } from "./menuTypes";
import { getProductRegistryRecord } from "./productImageRegistry";

export interface DishMediaInfo {
  productCode: string;
  image: string | null;
  alt: string;
  hasVerifiedImage: boolean;
  isCategoryPreview: boolean;
  isCustomUpload: boolean;
  isBeverageOrSweet: boolean;
  descriptionEn: string;
  descriptionMr: string;
}

/**
 * Resolves the WebP photograph for each menu product:
 * 1. Admin custom upload (`item.customImage`) if provided.
 * 2. Exact 1-to-1 SHA-256 verified product WebP from `verifiedWebpManifest.json`.
 * 3. Strictly matched culinary-family WebP photograph so savoury dishes visibly
 *    render real food photography while individual batch generation is queued.
 * 4. Beverages & Sweets never receive unrelated savoury curry/soup images.
 */
function getMatchedCulinaryFamilyWebp(
  item: MenuItem,
  categoryId: string
): string | null {
  const name = item.en.toUpperCase();

  // Never put savoury curry/soup photos on Beverages or Sweets
  if (
    categoryId === "hot-beverages" ||
    categoryId === "cold-beverages" ||
    categoryId === "sweet"
  ) {
    return null;
  }

  // Thalis & Maharashtrian Tat platters
  if (
    categoryId === "thali" ||
    name.includes("THALI") ||
    name.includes("TAT") ||
    name.includes("PITHLA") ||
    name.includes("MASWADI")
  ) {
    return "/images/maharashtrian-thali.webp";
  }

  // Roti, Paratha, Naan, Chapati, Bhakri, Kulcha
  if (categoryId === "roti" || categoryId === "paratha") {
    return "/images/aloo-paratha.webp";
  }

  // Dal specialties
  if (categoryId === "dal" || name.startsWith("DAL ")) {
    return "/images/dal-tadka.webp";
  }

  // Rice, Pulav, Biryani, Khichdi
  if (categoryId === "rice") {
    return "/images/veg-bryani.webp";
  }

  // Indo-Chinese Starters (photo depicts Paneer Chilli & Veg Manchurian platter)
  if (categoryId === "chinese-starter") {
    return "/images/paneer-chilli.webp";
  }

  // Indo-Chinese Noodles & Fried Rice
  if (categoryId === "noodles-and-rice") {
    return "/images/veg-hakka-noodles.webp";
  }

  // Raita, Papad & Soup (photo depicts Masala Papad, Bundi Raita & Tomato Soup spread)
  if (
    categoryId === "raita" ||
    categoryId === "papad" ||
    categoryId === "soup"
  ) {
    return "/images/masala-papad.webp";
  }

  // Pav Bhaji, Misal, Chole Bhatora, Puri Bhaji
  if (
    name.includes("PAV BHAJI") ||
    name.includes("MISAL") ||
    name.includes("SAMPLE") ||
    name.includes("BHATORA") ||
    name.includes("PURI BHAJI")
  ) {
    return "/images/pav-bhaji.webp";
  }

  // Snacks, Upvas & Maharashtrian Starters (photo depicts Batata Vada, Kothimbir Vadi & Sabudana Vada)
  if (
    categoryId === "snacks" ||
    categoryId === "upvas" ||
    categoryId === "maharashtrian-starter"
  ) {
    return "/images/kothambir-vadi.webp";
  }

  // Paneer & Kabab sub-families in Punjabi / Spl. Punjabi
  if (
    name.includes("TIKKA") ||
    name.includes("ANGARA") ||
    name.includes("BANJARA") ||
    name.includes("SULTANI") ||
    name.includes("KABAB") ||
    name.includes("TAWA")
  ) {
    return "/images/paneer-tikka-masala.webp";
  }

  if (
    name.includes("PANEER BUTTER") ||
    name.includes("MAKHNWALA") ||
    name.includes("LABABDAR") ||
    name.includes("PASANDA") ||
    name.includes("KOFTA") ||
    name.includes("JEEVAN SPECIAL")
  ) {
    return "/images/paneer-butter-masala.webp";
  }

  if (name.includes("PANEER")) {
    return "/images/paneer-kadhai.webp";
  }

  // Remaining Punjabi & Maharashtrian vegetable curries
  return "/images/veg-kolahapuri.webp";
}

export function getDishMedia(
  item: MenuItem,
  category?: MenuCategory
): DishMediaInfo {
  const record = getProductRegistryRecord(item.id);
  const productCode = record?.productCode || item.id;
  const catId = category?.id || record?.categoryId || "";
  const isBeverageOrSweet =
    catId === "hot-beverages" ||
    catId === "cold-beverages" ||
    catId === "sweet";

  const fallbackDescEn =
    item.customDescriptionEn ||
    category?.descriptionEn ||
    "Freshly prepared pure vegetarian dish at Jeevan Restaurant.";
  const fallbackDescMr =
    item.customDescriptionMr ||
    category?.descriptionMr ||
    "जीवन रेस्टॉरंटमध्ये ताजे तयार केलेले शुद्ध शाकाहारी पदार्थ.";

  if (item.customImage) {
    return {
      productCode,
      image: item.customImage,
      alt: `${item.en} (${item.mr})`,
      hasVerifiedImage: true,
      isCategoryPreview: false,
      isCustomUpload: true,
      isBeverageOrSweet,
      descriptionEn: fallbackDescEn,
      descriptionMr: fallbackDescMr,
    };
  }

  if (record?.imageUrl && record.matchStatus === "verified") {
    return {
      productCode,
      image: record.imageUrl,
      alt: `${item.en} (${item.mr})`,
      hasVerifiedImage: true,
      isCategoryPreview: false,
      isCustomUpload: false,
      isBeverageOrSweet,
      descriptionEn: fallbackDescEn,
      descriptionMr: fallbackDescMr,
    };
  }

  const familyWebp = getMatchedCulinaryFamilyWebp(item, catId);

  return {
    productCode,
    image: familyWebp,
    alt: `${item.en} (${item.mr})`,
    hasVerifiedImage: false,
    isCategoryPreview: Boolean(familyWebp),
    isCustomUpload: false,
    isBeverageOrSweet,
    descriptionEn: fallbackDescEn,
    descriptionMr: fallbackDescMr,
  };
}
