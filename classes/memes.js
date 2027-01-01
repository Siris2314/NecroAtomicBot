// Pictures that are drawn by the bot itself.
const { Canvas } = require("canvacord");
const GIFEncoder = require("gif-encoder-2");
const { asset, createCanvas, drawCircle, fitText, font, loadAvatar, loadImage, roundedPath, toPNG, wrapText } = require("./canvas");

/** Runs a function over every pixel of a canvas: ([r, g, b]) => [r, g, b]. */
function mapPixels(canvas, change) {
  const ctx = canvas.getContext("2d");
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    [data[i], data[i + 1], data[i + 2]] = change(data[i], data[i + 1], data[i + 2]);
  }
  ctx.putImageData(pixels, 0, 0);
}

function pictureCanvas(image, max = 1024) {
  const scale = Math.min(1, max / Math.max(image.width, image.height));
  const canvas = createCanvas(Math.max(1, Math.round(image.width * scale)), Math.max(1, Math.round(image.height * scale)));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const grey = (r, g, b) => 0.2125 * r + 0.7154 * g + 0.0721 * b;

/** Makes a gif from frames that are drawn by draw(ctx, index). */
function drawGif(size, frames, delay, draw) {
  const encoder = new GIFEncoder(size, size, "neuquant", false, frames);
  encoder.setRepeat(0);
  encoder.setDelay(delay);
  encoder.setTransparent(0x00ff00);
  encoder.start();
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  for (let i = 0; i < frames; i++) {
    ctx.clearRect(0, 0, size, size);
    draw(ctx, i);
    // A gif pixel is either visible or not, so soft edges become hard and the background gets the key colour.
    const pixels = ctx.getImageData(0, 0, size, size);
    for (let p = 0; p < pixels.data.length; p += 4) {
      if (pixels.data[p + 3] < 128) pixels.data.set([0, 255, 0, 255], p);
      else pixels.data[p + 3] = 255;
    }
    encoder.addFrame(pixels.data);
  }
  encoder.finish();
  return encoder.out.getData();
}

async function spinningAvatar(user) {
  const avatar = await loadAvatar(user, 256);
  const size = 240;
  const frames = 30;
  return drawGif(size, frames, 40, (ctx, i) => {
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate((Math.PI * 2 * i) / frames);
    drawCircle(ctx, avatar, -size / 2, -size / 2, size);
    ctx.restore();
  });
}

async function petpet(user) {
  const avatar = await loadAvatar(user, 128);
  const hands = await Promise.all(Array.from({ length: 10 }, (_, i) => loadImage(asset(`petpet/pet${i}.gif`))));
  const size = 128;
  return drawGif(size, 10, 40, (ctx, i) => {
    const squeeze = i < 5 ? i : 10 - i;
    const width = 0.8 + squeeze * 0.02;
    const height = 0.8 - squeeze * 0.05;
    ctx.drawImage(avatar, size * ((1 - width) / 2 + 0.1), size * (1 - height - 0.08), size * width, size * height);
    ctx.drawImage(hands[i], 0, 0, size, size);
  });
}

/** Recolours an avatar, keeping its light and dark parts. */
async function colorify(user, hex) {
  const canvas = pictureCanvas(await loadAvatar(user, 512));
  const target = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  mapPixels(canvas, (r, g, b) => {
    const light = grey(r, g, b) / 255;
    return target.map((value) => (light < 0.5 ? value * light * 2 : value + (255 - value) * (light - 0.5) * 2));
  });
  return toPNG(canvas);
}

async function deepFry(source) {
  const canvas = pictureCanvas(await loadImage(source));
  mapPixels(canvas, (r, g, b) => {
    const light = grey(r, g, b);
    return [r * 1.1, g, b * 0.9].map((value) => (light + (value - light) * 4 - 128) * 2.2 + 128 + (Math.random() - 0.5) * 40);
  });
  return canvas.toBuffer("image/jpeg", 12);
}

/** Melts a picture; the intensity goes from 1 to 10. */
async function magik(user, intensity) {
  const canvas = pictureCanvas(await loadAvatar(user, 512));
  const { width, height } = canvas;
  const ctx = canvas.getContext("2d");
  const from = ctx.getImageData(0, 0, width, height);
  const to = ctx.createImageData(width, height);
  const strength = intensity * 7;
  const waves = Array.from({ length: 6 }, () => ({
    x: (Math.random() - 0.5) * 0.05, y: (Math.random() - 0.5) * 0.05, phase: Math.random() * 7, angle: Math.random() * 7,
  }));
  const source = new Uint32Array(from.data.buffer);
  const result = new Uint32Array(to.data.buffer);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let dx = 0;
      let dy = 0;
      for (const wave of waves) {
        const value = Math.sin(x * wave.x + y * wave.y + wave.phase);
        dx += value * Math.cos(wave.angle);
        dy += value * Math.sin(wave.angle);
      }
      const sx = Math.min(width - 1, Math.max(0, Math.round(x + (dx * strength) / 3)));
      const sy = Math.min(height - 1, Math.max(0, Math.round(y + (dy * strength) / 3)));
      result[y * width + x] = source[sy * width + sx];
    }
  }
  ctx.putImageData(to, 0, 0);
  return toPNG(canvas);
}

async function crewmate(user) {
  const avatar = await loadAvatar(user, 512);
  const canvas = createCanvas(700, 800);
  const ctx = canvas.getContext("2d");
  ctx.lineWidth = 22;
  ctx.strokeStyle = "#111111";
  const part = (x, y, width, height, radius, color) => {
    roundedPath(ctx, x, y, width, height, radius);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.stroke();
  };
  part(60, 260, 160, 320, 60, "#8f0f12"); // backpack
  part(170, 560, 150, 210, 50, "#c51111"); // legs
  part(360, 560, 150, 210, 50, "#c51111");
  part(150, 40, 380, 620, 180, "#c51111"); // body
  roundedPath(ctx, 270, 150, 320, 200, 95);
  ctx.save();
  ctx.clip();
  ctx.drawImage(avatar, 270, 90, 320, 320);
  ctx.restore();
  ctx.stroke();
  // knife
  ctx.beginPath();
  ctx.moveTo(545, 470);
  ctx.lineTo(545, 290);
  ctx.quadraticCurveTo(650, 360, 625, 470);
  ctx.closePath();
  ctx.fillStyle = "#d9dfe6";
  ctx.fill();
  ctx.stroke();
  part(540, 470, 60, 120, 18, "#5b3a21");
  return toPNG(canvas);
}

async function simpCard(user) {
  const avatar = await loadAvatar(user, 1024);
  const canvas = createCanvas(1000, 1000);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(avatar, 0, 0, 1000, 1000);
  const tint = ctx.createLinearGradient(0, 0, 0, 1000);
  tint.addColorStop(0, "rgba(255, 105, 180, 0.15)");
  tint.addColorStop(1, "rgba(255, 20, 147, 0.75)");
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 1000, 1000);
  ctx.textAlign = "center";
  ctx.lineWidth = 24;
  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle = "#ff1493";
  ctx.font = font(300, "Poppins Bold");
  ctx.strokeText("SIMP", 500, 940);
  ctx.fillText("SIMP", 500, 940);
  return toPNG(canvas);
}

/** The "change my mind" table with a text on its sign. */
async function changeMyMind(text) {
  const base = await loadImage(Canvas.assets.image.get("CHANGEMYMIND"));
  const canvas = createCanvas(base.width, base.height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(base, 0, 0);
  // The sign stands at an angle. Its free part is 320 wide and 110 high.
  ctx.translate(310, 335);
  ctx.rotate(-0.39575);
  ctx.fillStyle = "#000000";
  ctx.textBaseline = "middle";
  let size = 52;
  let lines;
  do {
    ctx.font = font(size);
    lines = wrapText(ctx, text, 320);
  } while (lines.length * size * 1.15 > 110 && --size > 9);
  const top = 55 - ((lines.length - 1) * size * 1.15) / 2;
  lines.forEach((line, i) => ctx.fillText(line, 12, top + i * size * 1.15));
  return toPNG(canvas);
}

/** A comment below a YouTube video. */
async function youtubeComment(user, text) {
  const [base, avatar] = await Promise.all([Canvas.invert(Canvas.assets.image.get("YOUTUBE")).then(loadImage), loadAvatar(user, 128)]);
  const canvas = createCanvas(base.width, base.height);
  const ctx = canvas.getContext("2d");
  ctx.font = font(18);
  const lines = wrapText(ctx, text, 530);
  const extra = (lines.length - 1) * 25;
  canvas.height = base.height + extra;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // The buttons below the comment move down when it has more than one line.
  ctx.drawImage(base, 3, 95, base.width - 6, base.height - 98, 3, 95 + extra, base.width - 6, base.height - 98);
  drawCircle(ctx, avatar, 17, 33, 52);
  ctx.fillStyle = "#ffffff";
  fitText(ctx, user.username, 92, 50, 350, 20);
  const nameWidth = ctx.measureText(user.username).width;
  ctx.fillStyle = "#909090";
  ctx.font = font(15);
  const minutes = Math.floor(Math.random() * 58) + 2;
  ctx.fillText(`${minutes} minutes ago`, 92 + nameWidth + 15, 50);
  ctx.fillStyle = "#ffffff";
  ctx.font = font(18);
  lines.forEach((line, i) => ctx.fillText(line, 92, 80 + i * 25));
  return toPNG(canvas);
}

/** A wise quote below a peach tree. */
function oogway(text) {
  const canvas = createCanvas(900, 600);
  const ctx = canvas.getContext("2d");
  const sky = ctx.createLinearGradient(0, 0, 0, 600);
  sky.addColorStop(0, "#1b2a49");
  sky.addColorStop(0.6, "#7a4e7e");
  sky.addColorStop(1, "#f2a490");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 900, 600);
  ctx.fillStyle = "rgba(255, 244, 214, 0.9)";
  ctx.beginPath();
  ctx.arc(730, 130, 70, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 90; i++) {
    ctx.save();
    ctx.translate(Math.random() * 900, Math.random() * 600);
    ctx.rotate(Math.random() * 6);
    ctx.fillStyle = `rgba(255, ${170 + Math.random() * 60}, 200, ${0.35 + Math.random() * 0.5})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  let size = 52;
  let lines;
  do {
    ctx.font = font(size, "Poppins Bold");
    lines = wrapText(ctx, `“${text}”`, 780);
  } while (lines.length * size * 1.3 > 400 && --size > 14);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "#000000";
  ctx.shadowBlur = 12;
  const top = 280 - ((lines.length - 1) * size * 1.3) / 2;
  lines.forEach((line, i) => fitText(ctx, line, 450, top + i * size * 1.3, 820, size, "Poppins Bold"));
  ctx.font = font(30);
  ctx.fillText("Master Oogway", 450, 560);
  return toPNG(canvas);
}

async function ship(first, second, chance) {
  const canvas = createCanvas(700, 250);
  const ctx = canvas.getContext("2d");
  const [heart, a, b] = await Promise.all([loadImage(asset("heart.png")), loadAvatar(first, 256), loadAvatar(second, 256)]);
  ctx.drawImage(heart, 0, 0, 700, 250);
  ctx.drawImage(a, 75, 61, 128, 128);
  ctx.drawImage(b, 497, 61, 128, 128);
  ctx.textAlign = "center";
  ctx.fillStyle = "#000000";
  fitText(ctx, `${chance}%`, 350, 138, 160, 40, "Poppins Bold");
  return toPNG(canvas);
}

async function tweet(user, text) {
  const canvas = createCanvas(1000, 1000);
  const ctx = canvas.getContext("2d");
  ctx.font = font(40);
  const lines = wrapText(ctx, text, 900).slice(0, 14);
  const height = 330 + lines.length * 54;
  canvas.height = height;
  ctx.fillStyle = "#15202b";
  ctx.fillRect(0, 0, 1000, height);
  drawCircle(ctx, await loadAvatar(user, 128), 50, 45, 100);
  ctx.fillStyle = "#ffffff";
  fitText(ctx, user.displayName, 175, 88, 760, 36, "Poppins Bold");
  ctx.fillStyle = "#8899a6";
  fitText(ctx, `@${user.username}`, 175, 132, 760, 30);
  ctx.fillStyle = "#ffffff";
  lines.forEach((line, i) => fitText(ctx, line, 50, 215 + i * 54, 900, 40));
  ctx.fillStyle = "#8899a6";
  ctx.font = font(28);
  const date = new Date();
  ctx.fillText(date.toLocaleString("en-US", { timeStyle: "short", dateStyle: "medium" }), 50, height - 100);
  const amount = () => `${(Math.random() * 90 + 1).toFixed(1)}K`;
  ctx.fillText(`${amount()} Reposts   ${amount()} Likes`, 50, height - 45);
  return toPNG(canvas);
}

async function whoWouldWin(first, second) {
  const canvas = createCanvas(900, 560);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 900, 560);
  ctx.fillStyle = "#000000";
  ctx.textAlign = "center";
  ctx.font = font(56, "Poppins Bold");
  ctx.fillText("WHO WOULD WIN?", 450, 85);
  const avatars = await Promise.all([loadAvatar(first, 512), loadAvatar(second, 512)]);
  [first, second].forEach((user, i) => {
    ctx.drawImage(avatars[i], 60 + i * 420, 125, 360, 360);
    fitText(ctx, user.username, 240 + i * 420, 535, 380, 34);
  });
  return toPNG(canvas);
}

/** A pie chart with a legend. */
function pie(title, slices) {
  const canvas = createCanvas(600, 600);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 600, 600);
  ctx.fillStyle = "#333333";
  ctx.textAlign = "center";
  fitText(ctx, title, 300, 45, 560, 24, "Poppins Bold");
  const total = slices.reduce((sum, slice) => sum + slice.value, 0) || 1;
  let angle = -Math.PI / 2;
  slices.forEach((slice, i) => {
    const end = angle + (slice.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(300, 345);
    ctx.arc(300, 345, 220, angle, end);
    ctx.closePath();
    ctx.fillStyle = slice.color;
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.stroke();
    angle = end;
    const x = 300 + (i - (slices.length - 1) / 2) * 200;
    ctx.fillStyle = slice.color;
    ctx.fillRect(x - 80, 72, 22, 22);
    ctx.fillStyle = "#333333";
    ctx.textAlign = "left";
    fitText(ctx, `${slice.label} ${slice.value}`, x - 50, 91, 145, 20);
  });
  return toPNG(canvas);
}

function progress(fraction) {
  const canvas = createCanvas(400, 40);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, 400, 40);
  ctx.fillStyle = "#747f8d";
  ctx.fillRect(5, 5, 390, 30);
  ctx.fillStyle = "#43b581";
  ctx.fillRect(5, 5, Math.floor(390 * fraction), 30);
  return toPNG(canvas);
}

function swatch(hex) {
  const canvas = createCanvas(600, 160);
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 600, 0);
  gradient.addColorStop(0, "#000000");
  gradient.addColorStop(0.5, hex);
  gradient.addColorStop(1, "#ffffff");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 600, 160);
  return toPNG(canvas);
}

/** Turns a picture into rows of coloured emojis. */
async function emojiRows(source, size = 30) {
  const palette = [
    ["⬜", 230, 231, 232], ["⬛", 49, 55, 61], ["🟥", 221, 46, 68], ["🟧", 244, 144, 12], ["🟨", 253, 203, 88],
    ["🟩", 120, 177, 89], ["🟦", 85, 172, 238], ["🟪", 170, 142, 214], ["🟫", 193, 105, 79],
  ];
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(await loadImage(source), 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (__, x) => {
      const [r, g, b] = data.slice((y * size + x) * 4, (y * size + x) * 4 + 3);
      const distance = ([, pr, pg, pb]) => 2 * (r - pr) ** 2 + 4 * (g - pg) ** 2 + 3 * (b - pb) ** 2;
      return palette.reduce((best, entry) => (distance(entry) < distance(best) ? entry : best))[0];
    }).join("")
  );
}

/** A brand logo on a white card. */
async function logo({ svg, hex }) {
  const canvas = createCanvas(500, 400);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 500, 400);
  const colored = svg.replace("<svg ", `<svg width="260" height="260" fill="#${/^F{6}$/i.test(hex) ? "000000" : hex}" `);
  ctx.drawImage(await loadImage(Buffer.from(colored)), 120, 70, 260, 260);
  return toPNG(canvas);
}

module.exports = {
  changeMyMind, colorify, crewmate, deepFry, emojiRows, logo, magik, oogway, petpet, pie, progress, ship, simpCard, spinningAvatar, swatch, tweet, whoWouldWin, youtubeComment,
};
