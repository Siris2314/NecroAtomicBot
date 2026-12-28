const { EmbedBuilder } = require("discord.js");
const colors = require("../../classes/colors.json");
const { swatch } = require("../../classes/memes");
const { parseColor } = require("../../classes/util");

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const names = Object.entries(colors).filter(([, hex]) => /^#[\da-f]{6}$/i.test(hex));

/** The named colour that looks most like this one. */
function closestName(hex) {
  const target = rgb(hex);
  const distance = ([, other]) => rgb(other).reduce((sum, value, i) => sum + (value - target[i]) ** 2, 0);
  return names.reduce((best, entry) => (distance(entry) < distance(best) ? entry : best))[0];
}

module.exports = {
  name: "color",
  description: "Shows Details on a Color",
  usage: "<name or hex code>",
  async execute(message, args) {
    const hex = parseColor(args.join(" "));
    if (!hex) return message.channel.send("Not a valid color");
    const [r, g, b] = rgb(hex);
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(closestName(hex))
          .setDescription(`RGB Values: rgb(${r}, ${g}, ${b})\n\nBrightness: ${Math.round((r * 299 + g * 587 + b * 114) / 1000)}\n\nHex: ${hex}`)
          .setImage("attachment://color.png")
          .setColor(/** @type {any} */ (hex)),
      ],
      files: [{ attachment: swatch(hex), name: "color.png" }],
    });
  },
};
