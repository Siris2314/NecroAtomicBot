const { exec } = require("node:child_process");
const { EmbedBuilder } = require("discord.js");
const { isOwner, truncate } = require("../../classes/util");

const block = (text) => `\`\`\`xl\n${truncate(text.replaceAll("`", "'") || "(nothing)", 1000)}\n\`\`\``;

module.exports = {
  name: "bashexec",
  description: "Executes Code in Bash Console(Owner Only)",
  usage: "<command>",
  async execute(message, args) {
    if (!isOwner(message.author.id)) return message.channel.send("Owner Only Command");
    await message.channel.sendTyping();
    const command = args.join(" ") || "date";
    const { error, output } = await new Promise((resolve) => {
      exec(command, { timeout: 60_000, maxBuffer: 10 * 1024 * 1024 }, (failure, stdout, stderr) =>
        resolve({ error: failure, output: failure ? `${stdout}${stderr || failure.message}` : stdout + stderr })
      );
    });
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setAuthor({ name: "Command Executed!" })
          .addFields({ name: "📥 INPUT 📥", value: block(command) }, { name: "📤 OUTPUT 📤", value: block(output) })
          .setTimestamp()
          .setColor(error ? "#FF0000" : 123456)
          .setFooter({ text: `Requested by: ${message.author.tag}` }),
      ],
    });
  },
};
