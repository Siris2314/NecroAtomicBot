const { asset, createCanvas, drawCircle, fitText, font, loadAvatar, loadImage, toPNG } = require("./canvas");

const WIDTH = 1024;
const HEIGHT = 500;

const isColor = (value) => /^#?([\da-f]{3}|[\da-f]{6})$/i.test(value ?? "");
const color = (value, fallback) => (isColor(value) ? `#${value.replace("#", "")}` : fallback);

const FONTS = { roboto: "Roboto Black", gotham: "Poppins Bold", nexa: "Poppins Bold" };

/** The picture for new members. `options` are the settings of /welcomebanner. */
async function welcomeCard(member, options = {}) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");
  const family = FONTS[options.font] ?? "Poppins";

  const background = await loadImage(options.Background || asset("background.jpg"))
    .catch(() => loadImage(asset("background.jpg")));
  ctx.drawImage(background, 0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = color(options.AvatarColor, "#ffffff");
  ctx.beginPath();
  ctx.arc(512, 166, 128, 0, Math.PI * 2);
  ctx.fill();
  drawCircle(ctx, await loadAvatar(member.user), 393, 47, 238);

  ctx.textAlign = "center";
  ctx.shadowColor = "#000000";
  ctx.shadowBlur = 8;
  ctx.fillStyle = color(options.GreetingColor, "#ffffff");
  fitText(ctx, options.Greeting || "Welcome", 512, 360, 940, 68, family);
  ctx.fillStyle = color(options.NameColor, "#ffffff");
  fitText(ctx, member.user.username, 512, 410, 940, 42, family);
  ctx.fillStyle = color(options.messageColor, "#ffffff");
  fitText(ctx, options.Message || `Member number ${member.guild.memberCount} of this server`, 512, 455, 940, 32, family);
  return toPNG(canvas);
}

async function boostCard(member) {
  const canvas = createCanvas(800, 250);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(await loadImage(asset("N6vhJmN.png")), 0, 0, 800, 250);
  ctx.strokeStyle = "#9B59B6";
  ctx.strokeRect(0, 0, 800, 250);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = font(38);
  fitText(ctx, member.displayName, 510, 208, 540, 38);
  drawCircle(ctx, await loadAvatar(member.user), 25, 25, 200);
  return toPNG(canvas);
}

module.exports = { welcomeCard, boostCard };
