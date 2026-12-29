import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";
import { NextResponse } from "next/server";
import { getDb } from "@/server/db";
import {
  getAuthenticatedSession,
  getClientIp,
  safeImageFilenameSlug,
  validateImageBufferSignature,
  verifyCsrf,
  writeAuditLog,
} from "@/server/security";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  const session = await getAuthenticatedSession("OWNER");
  if (!session) {
    return NextResponse.json(
      { error: "Owner authentication required." },
      { status: 403 }
    );
  }
  if (!verifyCsrf(req, session)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  const ip = getClientIp(req);

  try {
    const form = await req.formData();
    const productId = String(form.get("productId") || "").trim();
    const file = form.get("file");

    if (!productId || !(file instanceof File)) {
      return NextResponse.json(
        { error: "productId and image file are required." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Image file must be under 5 MB." },
        { status: 413 }
      );
    }

    const allowedMime = ["image/webp", "image/jpeg", "image/png"];
    if (!allowedMime.includes(file.type)) {
      return NextResponse.json(
        { error: "Only WebP, JPEG, and PNG images are permitted." },
        { status: 415 }
      );
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const sigCheck = validateImageBufferSignature(rawBuffer);
    if (!sigCheck.valid) {
      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "REJECTED_INVALID_IMAGE_SIGNATURE",
        targetType: "UPLOAD",
        targetId: productId,
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: "File magic-byte signature does not match a valid image." },
        { status: 415 }
      );
    }

    const db = getDb();
    const prod = db
      .prepare("SELECT id, slug, en FROM products WHERE id = ?")
      .get(productId) as { id: string; slug: string; en: string } | undefined;

    if (!prod) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const safeWebpFilename = safeImageFilenameSlug(prod.slug);
    const imgDir = path.join(process.cwd(), "public", "images");
    const thumbDir = path.join(imgDir, "thumbs");
    fs.mkdirSync(thumbDir, { recursive: true });

    // Re-encode through sharp to sanitize payload, strip EXIF, and produce 16:10 WebP + thumbnail
    const optimizedWebp = await sharp(rawBuffer)
      .resize(1280, 800, { fit: "cover", position: "centre" })
      .webp({ quality: 86, effort: 6 })
      .toBuffer();

    const sha256 = crypto
      .createHash("sha256")
      .update(optimizedWebp)
      .digest("hex");

    // Duplicate photograph prevention across different products
    const dupRow = db
      .prepare(
        "SELECT product_code, en FROM products WHERE image_sha256 = ? AND id != ?"
      )
      .get(sha256, prod.id) as { product_code: string; en: string } | undefined;

    if (dupRow) {
      return NextResponse.json(
        {
          error: `Duplicate photograph rejected: identical image is already assigned to ${dupRow.en} (${dupRow.product_code}).`,
        },
        { status: 409 }
      );
    }

    const thumbWebp = await sharp(rawBuffer)
      .resize(400, 250, { fit: "cover", position: "centre" })
      .webp({ quality: 80 })
      .toBuffer();

    const destFull = path.resolve(imgDir, safeWebpFilename);
    const destThumb = path.resolve(thumbDir, safeWebpFilename);
    // Strict path traversal assertion
    if (!destFull.startsWith(path.resolve(imgDir))) {
      throw new Error("Path traversal blocked.");
    }

    fs.writeFileSync(destFull, optimizedWebp);
    fs.writeFileSync(destThumb, thumbWebp);

    const publicUrl = `/images/${safeWebpFilename}`;
    db.prepare(
      `UPDATE products
       SET image_url = ?, display_image_url = ?, image_sha256 = ?, updated_at = ?
       WHERE id = ?`
    ).run(publicUrl, publicUrl, sha256, new Date().toISOString(), prod.id);

    writeAuditLog({
      actorUserId: session.userId,
      actorRole: "OWNER",
      action: "PRODUCT_IMAGE_UPLOADED",
      targetType: "PRODUCT",
      targetId: prod.id,
      ipAddress: ip,
      metadata: { filename: safeWebpFilename, bytes: optimizedWebp.length },
    });

    return NextResponse.json({
      ok: true,
      imageUrl: publicUrl,
      thumbnailUrl: `/images/thumbs/${safeWebpFilename}`,
      sha256,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Image upload failed." },
      { status: 400 }
    );
  }
}
