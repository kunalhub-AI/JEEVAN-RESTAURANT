/**
 * Resumable Batch Food Image Generator for Jeevan Restaurant
 *
 * Generates unique, realistic DSLR Indian restaurant food photographs in batches
 * of 25 products (Batch 1: 001-025, Batch 2: 026-050, ...), converts directly to
 * optimized 1280x800 WebP inside `public/images/<slug>.webp`, verifies SHA-256
 * uniqueness so no duplicate image is ever accepted, and updates the manifest.
 *
 * Usage:
 *   $env:GEMINI_API_KEY="your_api_key"
 *   npm.cmd run generate-batch -- --batch=1
 *   npm.cmd run generate-batch -- --all
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execSync } from "node:child_process";
import sharp from "sharp";

const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, "src", "data", "verifiedWebpManifest.json");
const IMG_DIR = path.join(ROOT, "public", "images");

function buildCulinaryPrompt(product) {
  const portionNote = product.portion
    ? ` (${product.portion.toLowerCase()} portion presentation)`
    : "";
  return [
    `Ultra-realistic 4K DSLR commercial Indian restaurant food photograph of "${product.en}" (${product.mr}) from category "${product.categoryEn}"${portionNote}.`,
    `Authentic pure-vegetarian Indian presentation with natural textures, realistic ingredients, handcrafted dark ceramic or brushed brass tableware on a refined dark emerald stone & warm wooden fine-dining table.`,
    `Cinematic warm directional restaurant lighting, soft natural shadows, shallow depth of field, sharp focus on the food, zero text, zero prices, zero logos, zero watermarks.`,
  ].join(" ");
}

async function generateViaImagen(apiKey, prompt) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(
    apiKey
  )}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      instances: [{ prompt }],
      parameters: {
        sampleCount: 1,
        aspectRatio: "16:9",
        personGeneration: "dont_allow",
      },
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  const data = await res.json();
  const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) {
    throw new Error("No image bytes returned by Imagen API.");
  }
  return Buffer.from(b64, "base64");
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error(
      "Missing GEMINI_API_KEY environment variable. Set $env:GEMINI_API_KEY before running batch generation."
    );
    process.exit(1);
  }

  if (!fs.existsSync(MANIFEST_PATH)) {
    execSync("node scripts/verify-and-sync-images.mjs", { stdio: "inherit" });
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  const args = process.argv.slice(2);
  const batchArg = args.find((a) => a.startsWith("--batch="));
  const runAll = args.includes("--all");

  if (!batchArg && !runAll) {
    console.error("Specify --batch=<1..12> or --all");
    process.exit(1);
  }

  let targets = manifest.products;
  if (batchArg) {
    const batchNum = Number(batchArg.split("=")[1]);
    const startIdx = (batchNum - 1) * 25;
    const endIdx = startIdx + 25;
    targets = targets.slice(startIdx, endIdx);
    console.log(
      `Processing Batch ${batchNum} (products ${startIdx + 1}..${Math.min(
        endIdx,
        manifest.products.length
      )})`
    );
  }

  const existingHashes = new Set(
    manifest.products.filter((p) => p.sha256).map((p) => p.sha256)
  );

  let generated = 0;
  for (const product of targets) {
    const destPath = path.join(IMG_DIR, product.expectedFilename);
    if (product.verifiedValid && fs.existsSync(destPath)) {
      console.log(`[SKIP] ${product.productCode} (${product.expectedFilename}) already verified.`);
      continue;
    }

    console.log(`[GEN] ${product.productCode} -> ${product.en} (${product.expectedFilename})...`);
    const prompt = buildCulinaryPrompt(product);
    const rawBuffer = await generateViaImagen(apiKey, prompt);

    const webpBuffer = await sharp(rawBuffer)
      .resize(1280, 800, { fit: "cover", position: "centre" })
      .webp({ quality: 86, effort: 6 })
      .toBuffer();

    const hash = crypto.createHash("sha256").update(webpBuffer).digest("hex");
    if (existingHashes.has(hash)) {
      throw new Error(
        `Duplicate SHA-256 hash detected for ${product.productCode}! Refusing to save duplicate image.`
      );
    }

    fs.writeFileSync(destPath, webpBuffer);
    existingHashes.add(hash);
    generated++;
    console.log(`[OK] Saved ${product.expectedFilename} (SHA-256: ${hash.slice(0, 12)}...)`);
  }

  console.log(`Generated ${generated} new unique WebP images. Running verification sync...`);
  execSync("node scripts/verify-and-sync-images.mjs", { stdio: "inherit" });
}

main().catch((err) => {
  console.error("Batch generation stopped:", err.message);
  process.exit(1);
});
