const { createCanvas, font, toPNG } = require("./canvas");

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // without characters that look alike
const random = (min, max) => min + Math.random() * (max - min);

/** Draws a random code as a distorted picture. */
function createCaptcha(length = 6) {
  const text = Array.from({ length }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join("");
  const canvas = createCanvas(320, 110);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#1e1f22";
  ctx.fillRect(0, 0, 320, 110);

  // decoy letters
  ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
  for (let i = 0; i < 25; i++) {
    ctx.font = font(18);
    ctx.fillText(LETTERS[Math.floor(Math.random() * LETTERS.length)], random(0, 310), random(15, 110));
  }

  ctx.textAlign = "center";
  [...text].forEach((letter, index) => {
    ctx.save();
    ctx.translate(35 + index * 50, random(50, 70));
    ctx.rotate(random(-0.4, 0.4));
    ctx.font = font(44, "Poppins Bold");
    ctx.fillStyle = "#32cf7e";
    ctx.fillText(letter, 0, 15);
    ctx.restore();
  });

  ctx.strokeStyle = "#32cf7e";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, random(30, 80));
  for (let x = 40; x <= 320; x += 40) ctx.lineTo(x, random(30, 80));
  ctx.stroke();
  return { text, image: toPNG(canvas) };
}

module.exports = { createCaptcha };
