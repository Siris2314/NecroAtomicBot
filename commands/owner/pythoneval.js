const { execFile } = require("node:child_process");
const { EmbedBuilder } = require("discord.js");
const { isOwner, truncate } = require("../../classes/util");

const block = (text, language = "") => `\`\`\`${language}\n${truncate(text.replaceAll("`", "'") || "(nothing)", 1000)}\n\`\`\``;

module.exports = {
  name: "pyeval",
  description: "Python Eval Command(Owner Only)",
  usage: "<code>",
  async execute(message, args) {
    if (!isOwner(message.author.id)) return message.channel.send("Owner Only Command");
    // Line breaks matter in Python, so the code is taken from the message instead of the split arguments.
    const code = args.length ? message.content.slice(message.content.toLowerCase().indexOf("pyeval") + 6).trim().replace(/^```(py(thon)?)?\n?|```$/g, "") : "";
    if (!code) return message.reply("There is nothing to be pyevaled");
    const { error, output } = await new Promise((resolve) => {
      execFile(process.platform === "win32" ? "python" : "python3", ["-c", code], { timeout: 60_000 }, (failure, stdout, stderr) =>
        resolve({ error: failure, output: failure ? `${stdout}${stderr || failure.message}` : stdout + stderr })
      );
    });
    return message.reply({
      embeds: [
        new EmbedBuilder()
          .setTitle(error ? "PYTHON EVAL ERROR" : "PYTHON EVAL")
          .addFields({ name: "Command:", value: block(code, "py") }, { name: "RESULT:", value: block(output) })
          .setColor(error ? "Red" : "Blue"),
      ],
    });
  },
};
