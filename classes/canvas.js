const path = require("node:path");
const { createCanvas, GlobalFonts, loadImage: loadLocal } = require("@napi-rs/canvas");
const { getPublicFile } = require("./http");

const ASSETS = path.join(__dirname, "..", "assets");
const asset = (name) => path.join(ASSETS, name);

GlobalFonts.registerFromPath(asset("Poppins-Regular.ttf"), "Poppins");
GlobalFonts.registerFromPath(asset("Poppins-SemiBold.ttf"), "Poppins Bold");
GlobalFonts.registerFromPath(asset("Roboto-Black.ttf"), "Roboto Black");
GlobalFonts.registerFromPath(asset("NotoSansKR-Regular.otf"), "Noto Sans KR");

/** Font stack that also covers names written in Korean, Japanese or Chinese. */
const font = (size, family = "Poppins") => `${size}px "${family}", "Noto Sans KR", sans-serif`;

/** Loads a picture from a buffer, a path or a URL. */
const loadImage = async (source) =>
  loadLocal(typeof source === "string" && /^https?:/.test(source) ? await getPublicFile(source) : source);

const avatarURL = (user, size = 512) => user.displayAvatarURL({ extension: "png", forceStatic: true, size });
/** The avatar as a file, for libraries that would download a link themselves. */
const avatarFile = (user, size) => getPublicFile(avatarURL(user, size));
const loadAvatar = async (user, size) => loadImage(avatarURL(user, size));

function roundedPath(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, Math.min(radius, Math.abs(width) / 2, height / 2));
}

function drawCircle(ctx, image, x, y, diameter) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + diameter / 2, y + diameter / 2, diameter / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(image, x, y, diameter, diameter);
  ctx.restore();
}

/** Lowers the font size until the text fits, then draws it. */
function fitText(ctx, text, x, y, maxWidth, size, family) {
  let current = size;
  do ctx.font = font(current, family);
  while (ctx.measureText(text).width > maxWidth && --current > 10);
  ctx.fillText(text, x, y);
}

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = "";
  for (const word of String(text).split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else line = candidate;
  }
  if (line) lines.push(line);
  return lines;
}

const toPNG = (canvas) => canvas.toBuffer("image/png");

module.exports = {
  asset, font, createCanvas, loadImage, loadAvatar, avatarFile, avatarURL, roundedPath, drawCircle, fitText, wrapText, toPNG,
};
