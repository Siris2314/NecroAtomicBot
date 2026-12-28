const { inspect } = require("node:util");
const { EmbedBuilder } = require("discord.js");
const { isOwner, truncate } = require("../../classes/util");

module.exports = {
  name: "eval",
  description: "Eval Command(Owner Only)",
  usage: "<code>",
  async execute(message, args, client) {
    if (!isOwner(message.author.id)) return message.channel.send("Owner Only Command");
    const code = args.join(" ").replace(/^```(js|javascript)?|```$/g, "");
    if (!code.trim()) return message.channel.send("Please provide code to run");
    let title = "Output: ";
    let output;
    try {
      const result = await eval(code);
      output = typeof result === "string" ? result : inspect(result, { depth: 1 });
    } catch (error) {
      title = "An Error has occured";
      output = String(error);
    }
    // The keys in the settings must never end up in a channel.
    for (const secret of [client.token, process.env.mongoPath]) if (secret) output = output.replaceAll(secret, "[hidden]");
    const answer = await message.channel.send({
      embeds: [new EmbedBuilder().setTitle(title).setDescription(`\`\`\`js\n${truncate(output.replaceAll("```", "'''"), 4000)}\n\`\`\``)],
    });
    await answer.react("✅");
    await answer.react("❌");
    const reactions = await answer.awaitReactions({
      filter: (reaction, user) => ["✅", "❌"].includes(reaction.emoji.name) && user.id === message.author.id, max: 1, time: 5 * 60_000,
    });
    if (reactions.has("❌")) return answer.delete();
    return answer.reactions.removeAll().catch(() => {});
  },
};
