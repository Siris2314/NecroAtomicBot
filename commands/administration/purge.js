const { EmbedBuilder } = require("discord.js");
const Guild = require("../../schemas/Guild");

const MODES = {
  bots: { help: "Delete messages sent by bots. (Ignore humans)", test: (m) => m.author.bot },
  humans: { help: "Delete messages sent by humans. (Ignore bots)", test: (m) => !m.author.bot },
  embeds: { help: "Delete messages containing rich embeds.", test: (m) => m.embeds.length > 0 },
  files: { help: "Delete messages containing files/images/attachments.", test: (m) => m.attachments.size > 0 },
  mentions: {
    help: "Delete messages containing member/user/channel/role mentions.",
    test: ({ mentions }) => mentions.users.size + mentions.channels.size + mentions.roles.size > 0,
  },
  pins: { help: "Delete messages which are pinned.", test: (m) => m.pinned },
  text: {
    help: "Delete messages containing only text. (Ignores files/images/attachments, embeds)",
    test: (m) => !m.attachments.size && !m.embeds.length,
  },
  match: { help: "Delete messages containing text.", needsText: true, test: (m, text) => m.content.includes(text) },
  not: { help: "Delete messages not containing text.", needsText: true, test: (m, text) => !m.content.includes(text) },
  startswith: { help: "Delete messages starts with text.", needsText: true, test: (m, text) => m.content.startsWith(text) },
  endswith: { help: "Delete messages ends with text.", needsText: true, test: (m, text) => m.content.endsWith(text) },
};

async function sendHelp(message) {
  const { prefix } = await Guild.findOne({ guildID: message.guild.id }).lean();
  const lines = Object.entries(MODES).map(
    ([name, { help, needsText }]) => `\`${prefix} purge <amount> ${name}${needsText ? " <text>" : ""}\` - ${help}`
  );
  return message.channel.send({
    embeds: [
      new EmbedBuilder()
        .setColor("Blue")
        .setTitle("Purge | Clear | Delete | Prune")
        .setDescription(
          "Delete a number of messages from a channel. (Ignores the pinned messages and limit is 100)\n\n" +
            [`\`${prefix} purge <amount>\` - Delete a number of messages.`, ...lines].join("\n")
        )
        .setFooter({ text: message.author.username, iconURL: message.author.displayAvatarURL() })
        .setTimestamp(),
    ],
  });
}

module.exports = {
  name: "purge",
  description: "Purges messages but with a lot more stuff",
  usage: "<2-100> [bots, humans, embeds, files, mentions, pins, text, match, not, startswith or endswith] [text]",
  permission: "ManageMessages",
  async execute(message, args, client) {
    const amount = Number(args[0]);
    const mode = args[1]?.toLowerCase();
    const text = args.slice(2).join(" ");
    const filter = mode ? MODES[mode] : { test: () => true };
    if (!args[0] || !filter || (filter.needsText && !text)) return sendHelp(message);
    if (!Number.isInteger(amount) || amount < 2 || amount > 100) {
      return message.channel.send("Please enter a number of message between 2 and 100.");
    }

    await message.delete().catch(() => {});
    const fetched = await message.channel.messages.fetch({ limit: amount, before: message.id });
    const matching = fetched.filter((entry) => (mode === "pins" ? entry.pinned : !entry.pinned) && filter.test(entry, text));
    // The second argument skips messages older than 14 days, which Discord refuses to delete in bulk.
    const deleted = matching.size ? await message.channel.bulkDelete(matching, true) : matching;
    const answer = await message.channel.send({
      embeds: [new EmbedBuilder().setColor("#00ffff").setDescription(`✅ Cleared **${deleted.size}**/**${amount}** messages!`)],
    });
    setTimeout(() => answer.delete().catch(() => {}), 10_000);
  },
};
