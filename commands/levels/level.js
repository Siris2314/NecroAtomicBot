const { asset, createCanvas, fitText, loadAvatar, loadImage, roundedPath, toPNG } = require("../../classes/canvas");
const { fetch: fetchLevel, xpFor } = require("../../classes/levels");
const { fetchTime } = require("../../classes/voicelevels");
const { findMember } = require("../../classes/target");

const WIDTH = 1080;
const HEIGHT = 400;

/** @param {{ level: number, xp: number, position: number | null, voiceTime: number }} stats */
async function drawCard(member, stats) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");
  const [background, avatar] = await Promise.all([loadImage(asset("background.jpg")), loadAvatar(member.user, 256)]);

  roundedPath(ctx, 0, 0, WIDTH, HEIGHT, 50);
  ctx.clip();
  const scale = Math.max(WIDTH / background.width, HEIGHT / background.height);
  ctx.drawImage(
    background,
    (WIDTH - background.width * scale) / 2, (HEIGHT - background.height * scale) / 2,
    background.width * scale, background.height * scale
  );
  ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
  ctx.fillRect(40, 0, 240, HEIGHT);

  ctx.save();
  roundedPath(ctx, 70, 30, 180, 180, 30);
  ctx.clip();
  ctx.drawImage(avatar, 70, 30, 180, 180);
  ctx.restore();

  const box = (x, y, width, height, radius, color) => {
    roundedPath(ctx, x, y, width, height, radius);
    ctx.fillStyle = color;
    ctx.fill();
  };
  const label = (text, x, y, maxWidth, size, align = "left") => {
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "#000000";
    ctx.shadowBlur = 15;
    ctx.textAlign = align;
    fitText(ctx, text, x, y, maxWidth, size, "Poppins Bold");
    ctx.shadowBlur = 0;
  };

  box(70, 240, 180, 50, 10, "#6eaedb");
  label(stats.position ? `Rank #${stats.position}` : "No rank", 160, 276, 165, 30, "center");
  box(70, 320, 180, 50, 10, "#6eaedb");
  label(`${stats.xp.toLocaleString("en-US")} XP`, 160, 356, 165, 30, "center");

  label(member.user.username, 320, 80, 400, 39);
  label(member.guild.name, 320, 120, 400, 30);
  label(`LEVEL: ${stats.level}`, 1025, 80, 300, 55, "right");

  const start = xpFor(stats.level);
  const next = xpFor(stats.level + 1);
  const progress = Math.min(1, Math.max(0, (stats.xp - start) / (next - start)));
  box(320, 160, 730, 50, 15, "rgba(255, 255, 255, 0.2)");
  if (progress > 0) box(320, 160, Math.max(30, 730 * progress), 50, 15, "rgba(255, 0, 0, 0.6)");
  label(`${stats.xp.toLocaleString("en-US")}/${next.toLocaleString("en-US")}`, 685, 196, 700, 30, "center");

  box(320, 305, 730, 70, 15, "rgba(0, 0, 0, 0.35)");
  const hours = Math.floor(stats.voiceTime / 3_600_000);
  const minutes = Math.floor((stats.voiceTime % 3_600_000) / 60_000);
  label(`Time in voice channels: ${hours} h ${minutes} min`, 685, 350, 700, 28, "center");
  return toPNG(canvas);
}

module.exports = {
  name: "level",
  description: "Returns levels of a user",
  usage: "[@user]",
  drawCard,
  async execute(message, args) {
    const member = (await findMember(message, args[0])) ?? message.member;
    const [level, voiceTime] = await Promise.all([fetchLevel(member.id, message.guild.id), fetchTime(member.id, message.guild.id)]);
    await message.channel.send({ files: [{ attachment: await drawCard(member, { ...level, voiceTime }), name: "rank.png" }] });
  },
};
