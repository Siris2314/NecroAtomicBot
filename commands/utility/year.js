const { progress } = require("../../classes/memes");

module.exports = {
  name: "year",
  description: "Displays Year So Far",
  async execute(message) {
    const year = message.createdAt.getUTCFullYear();
    const start = Date.UTC(year, 0);
    const fraction = (message.createdTimestamp - start) / (Date.UTC(year + 1, 0) - start);
    await message.channel.send({
      content: `**${year}** is **${(fraction * 100).toFixed(8)}%** complete.`,
      files: [{ attachment: progress(fraction), name: "yearprogress.png" }],
    });
  },
};
