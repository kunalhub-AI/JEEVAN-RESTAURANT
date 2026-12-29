import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const ROOT = process.cwd();
const MENU_PATH = path.join(ROOT, "src", "data", "menu.json");
const IMG_DIR = path.join(ROOT, "public", "images");
const MANIFEST_OUT = path.join(ROOT, "src", "data", "verifiedWebpManifest.json");
const PUBLIC_ANDROID_OUT = path.join(ROOT, "public", "android-product-manifest.json");

export function toDishSlug(enName) {
  return enName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function getFamilyPreviewUrl(item, catId) {
  const name = item.en.toUpperCase();
  if (catId === "hot-beverages" || catId === "cold-beverages" || catId === "sweet") return null;
  if (catId === "thali" || name.includes("THALI") || name.includes("TAT") || name.includes("PITHLA") || name.includes("MASWADI")) return "/images/maharashtrian-thali.webp";
  if (catId === "roti" || catId === "paratha") return "/images/aloo-paratha.webp";
  if (catId === "dal" || name.startsWith("DAL ")) return "/images/dal-tadka.webp";
  if (catId === "rice") return "/images/veg-bryani.webp";
  if (catId === "chinese-starter") return "/images/paneer-chilli.webp";
  if (catId === "noodles-and-rice") return "/images/veg-hakka-noodles.webp";
  if (catId === "raita" || catId === "papad" || catId === "soup") return "/images/masala-papad.webp";
  if (name.includes("PAV BHAJI") || name.includes("MISAL") || name.includes("SAMPLE") || name.includes("BHATORA") || name.includes("PURI BHAJI")) return "/images/pav-bhaji.webp";
  if (catId === "snacks" || catId === "upvas" || catId === "maharashtrian-starter") return "/images/kothambir-vadi.webp";
  if (name.includes("TIKKA") || name.includes("ANGARA") || name.includes("BANJARA") || name.includes("SULTANI") || name.includes("KABAB") || name.includes("TAWA")) return "/images/paneer-tikka-masala.webp";
  if (name.includes("PANEER BUTTER") || name.includes("MAKHNWALA") || name.includes("LABABDAR") || name.includes("PASANDA") || name.includes("KOFTA") || name.includes("JEEVAN SPECIAL")) return "/images/paneer-butter-masala.webp";
  if (name.includes("PANEER")) return "/images/paneer-kadhai.webp";
  return "/images/veg-kolahapuri.webp";
}

function sha256File(filePath) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash("sha256").update(buf).digest("hex");
}

async function verifyAndSync() {
  const args = process.argv.slice(2);
  const urlArg = args.find((a) => a.startsWith("--url="));
  const baseUrl = urlArg ? urlArg.split("=")[1].replace(/\/$/, "") : null;

  const menu = JSON.parse(fs.readFileSync(MENU_PATH, "utf8"));
  if (!fs.existsSync(IMG_DIR)) {
    fs.mkdirSync(IMG_DIR, { recursive: true });
  }

  const seenSlugs = new Map();
  const seenHashes = new Map();
  const duplicateFilenames = [];
  const duplicateHashes = [];
  const brokenFiles = [];
  const products = [];

  let counter = 1;
  for (const cat of menu.categories) {
    for (const item of cat.items) {
      const productCode = `product-${String(counter).padStart(3, "0")}`;
      const slug = toDishSlug(item.en);
      const filename = `${slug}.webp`;
      const publicUrl = `/images/${filename}`;
      const diskPath = path.join(IMG_DIR, filename);

      if (seenSlugs.has(filename)) {
        duplicateFilenames.push({
          filename,
          firstProduct: seenSlugs.get(filename),
          secondProduct: productCode,
        });
      } else {
        seenSlugs.set(filename, productCode);
      }

      let existsOnDisk = fs.existsSync(diskPath);
      let sha256 = null;
      let bytes = 0;
      let width = null;
      let height = null;
      let isDuplicateContent = false;
      let isCorrupt = false;

      if (existsOnDisk) {
        try {
          const stat = fs.statSync(diskPath);
          bytes = stat.size;
          if (bytes < 512) {
            isCorrupt = true;
            brokenFiles.push({ productCode, filename, reason: "File too small (<512B)" });
          } else {
            const meta = await sharp(diskPath).metadata();
            width = meta.width || null;
            height = meta.height || null;
            if (!width || !height || meta.format !== "webp") {
              isCorrupt = true;
              brokenFiles.push({
                productCode,
                filename,
                reason: `Invalid format (${meta.format}) or dimensions`,
              });
            } else {
              sha256 = sha256File(diskPath);
              if (seenHashes.has(sha256)) {
                isDuplicateContent = true;
                duplicateHashes.push({
                  sha256,
                  firstProduct: seenHashes.get(sha256),
                  duplicateProduct: `${productCode} (${filename})`,
                });
              } else {
                seenHashes.set(sha256, `${productCode} (${filename})`);
              }
            }
          }
        } catch (err) {
          isCorrupt = true;
          brokenFiles.push({ productCode, filename, reason: err.message });
        }
      }

      const verifiedValid = existsOnDisk && !isCorrupt && !isDuplicateContent;
      const familyPreviewUrl = getFamilyPreviewUrl(item, cat.id);

      products.push({
        productCode,
        itemId: item.id,
        categoryId: cat.id,
        categoryEn: cat.en,
        categoryMr: cat.mr,
        en: item.en,
        mr: item.mr,
        price: item.price,
        priceDisplay: item.priceDisplay,
        portion: item.portion || null,
        slug,
        expectedFilename: filename,
        imageUrl: verifiedValid ? publicUrl : null,
        displayImageUrl: verifiedValid ? publicUrl : familyPreviewUrl,
        targetImageUrl: publicUrl,
        existsOnDisk,
        verifiedValid,
        sha256: verifiedValid ? sha256 : null,
        bytes: verifiedValid ? bytes : 0,
        width: verifiedValid ? width : null,
        height: verifiedValid ? height : null,
        status: verifiedValid
          ? "VERIFIED"
          : isDuplicateContent
          ? "REJECTED_DUPLICATE_SHA256"
          : isCorrupt
          ? "BROKEN_IMAGE_FILE"
          : "MISSING_IMAGE",
      });

      counter++;
    }
  }

  // Detect any unmapped files inside public/images
  const diskFiles = fs
    .readdirSync(IMG_DIR)
    .filter((f) => !fs.statSync(path.join(IMG_DIR, f)).isDirectory());
  const unmappedFiles = diskFiles.filter((f) => !seenSlugs.has(f));

  // Optional live HTTP rendering verification
  let httpResults = null;
  if (baseUrl) {
    let passedHttp = 0;
    let failedHttp = [];
    for (const p of products.filter((x) => x.verifiedValid && x.imageUrl)) {
      try {
        const res = await fetch(`${baseUrl}${p.imageUrl}`);
        const ct = res.headers.get("content-type") || "";
        if (res.status === 200 && ct.includes("image/webp")) {
          passedHttp++;
        } else {
          failedHttp.push({
            productCode: p.productCode,
            url: p.imageUrl,
            status: res.status,
            contentType: ct,
          });
        }
      } catch (err) {
        failedHttp.push({
          productCode: p.productCode,
          url: p.imageUrl,
          error: err.message,
        });
      }
    }
    httpResults = {
      baseUrl,
      testedCount: passedHttp + failedHttp.length,
      passedHttp,
      failedCount: failedHttp.length,
      failures: failedHttp,
    };
  }

  const verifiedCount = products.filter((p) => p.verifiedValid).length;
  const missingCount = products.filter((p) => !p.existsOnDisk).length;

  const summary = {
    generatedAt: new Date().toISOString(),
    targetPromptCount: 291,
    verifiedMenuProductCount: products.length,
    menuDiscrepancyNote:
      products.length !== 291
        ? `Original 8 uploaded menu images contain exactly ${products.length} products (${291 - products.length} fewer than 291; no fake dishes were invented).`
        : "Exact 291 match.",
    totalUniqueImageFilesOnDisk: seenHashes.size,
    totalVerifiedMappedProducts: verifiedCount,
    missingImagesCount: missingCount,
    duplicateFilenameCount: duplicateFilenames.length,
    duplicateSha256ContentCount: duplicateHashes.length,
    brokenImageFileCount: brokenFiles.length,
    unmappedDiskFilesCount: unmappedFiles.length,
    httpVerification: httpResults,
    duplicateFilenames,
    duplicateHashes,
    brokenFiles,
    unmappedFiles,
  };

  const manifestPayload = {
    restaurant: menu.restaurant,
    summary,
    products,
  };

  fs.writeFileSync(MANIFEST_OUT, JSON.stringify(manifestPayload, null, 2), "utf8");
  fs.writeFileSync(
    PUBLIC_ANDROID_OUT,
    JSON.stringify(manifestPayload, null, 2),
    "utf8"
  );

  console.log("=== JEEVAN RESTAURANT SHA-256 PRODUCT IMAGE AUDIT ===");
  console.log(JSON.stringify(summary, null, 2));
}

verifyAndSync().catch((err) => {
  console.error(err);
  process.exit(1);
});
