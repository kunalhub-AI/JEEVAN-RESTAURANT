import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const IMG_DIR = path.join(ROOT, "public", "images");

const SOURCE_TO_TARGET_WEBP = [
  { src: "punjabi-paneer.jpg", dest: "paneer-kadhai.webp" },
  { src: "paneer-butter-masala.jpg", dest: "paneer-butter-masala.webp" },
  { src: "paneer-tikka.jpg", dest: "paneer-tikka-masala.webp" },
  { src: "veg-kolhapuri.jpg", dest: "veg-kolahapuri.webp" },
  { src: "maharashtrian-thali.jpg", dest: "maharashtrian-thali.webp" },
  { src: "paratha-roti.jpg", dest: "aloo-paratha.webp" },
  { src: "dal-tadka.jpg", dest: "dal-tadka.webp" },
  { src: "veg-biryani.jpg", dest: "veg-bryani.webp" },
  { src: "chinese-starters.jpg", dest: "paneer-chilli.webp" },
  { src: "chinese-noodles.jpg", dest: "veg-hakka-noodles.webp" },
  { src: "snacks-starters.jpg", dest: "kothambir-vadi.webp" },
  { src: "pav-bhaji.jpg", dest: "pav-bhaji.webp" },
  { src: "raita-papad-soup.jpg", dest: "masala-papad.webp" },
];

async function run() {
  let converted = 0;
  for (const { src, dest } of SOURCE_TO_TARGET_WEBP) {
    const srcPath = path.join(IMG_DIR, src);
    const destPath = path.join(IMG_DIR, dest);

    if (!fs.existsSync(srcPath)) {
      if (fs.existsSync(destPath)) {
        console.log(`Already converted: ${dest}`);
        continue;
      }
      throw new Error(`Missing source image: ${srcPath}`);
    }

    await sharp(srcPath)
      .resize(1280, 800, { fit: "cover", position: "centre" })
      .webp({ quality: 86, effort: 6 })
      .toFile(destPath);

    fs.unlinkSync(srcPath);
    converted++;
    console.log(`Converted ${src} -> ${dest}`);
  }
  console.log(`Done. Converted ${converted} verified photos to optimized 16:10 WebP.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
