import sharp from "sharp";
import { mkdir } from "fs/promises";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const SOURCE = resolve(ROOT, "images/logo.png");
const OUTPUT = resolve(ROOT, "public");

const ICON_SIZES = [
  { name: "favicon-16x16.png", size: 16 },
  { name: "favicon-32x32.png", size: 32 },
  { name: "apple-touch-icon.png", size: 180 },
  { name: "android-chrome-192x192.png", size: 192 },
  { name: "android-chrome-512x512.png", size: 512 },
];

const OG_SIZES = [
  { name: "og-image.png", width: 1200, height: 630 },
  { name: "twitter-image.png", width: 1200, height: 630 },
];

async function generateSquareIcons() {
  const promises = ICON_SIZES.map(({ name, size }) =>
    sharp(SOURCE)
      .resize(size, size, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .png()
      .toFile(resolve(OUTPUT, name))
      .then(() => console.log(`  ✓ ${name} (${size}x${size})`))
  );
  await Promise.all(promises);
}

async function generateFaviconIco() {
  const buf = await sharp(SOURCE)
    .resize(48, 48, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } })
    .png()
    .toBuffer();

  await sharp(buf).toFile(resolve(OUTPUT, "favicon.ico"));
  console.log("  ✓ favicon.ico (48x48)");
}

async function generateOgImages() {
  const promises = OG_SIZES.map(async ({ name, width, height }) => {
    const logoSize = Math.round(height * 0.6);

    const resizedLogo = await sharp(SOURCE)
      .resize(logoSize, logoSize, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .png()
      .toBuffer();

    const left = Math.round((width - logoSize) / 2);
    const top = Math.round((height - logoSize) / 2);

    await sharp({
      create: { width, height, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } },
    })
      .composite([{ input: resizedLogo, left, top }])
      .png()
      .toFile(resolve(OUTPUT, name));

    console.log(`  ✓ ${name} (${width}x${height})`);
  });
  await Promise.all(promises);
}

async function main() {
  await mkdir(OUTPUT, { recursive: true });

  console.log("Generating icons from images/logo.png → public/\n");

  await generateSquareIcons();
  await generateFaviconIco();
  await generateOgImages();

  console.log("\nDone!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
