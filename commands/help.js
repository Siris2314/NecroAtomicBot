const { EmbedBuilder } = require("discord.js");
const Guild = require("../schemas/Guild");
const { asset } = require("../classes/canvas");
const paginate = require("../classes/paginator");
const { suggest } = require("../classes/suggest");
const { chunk, truncate } = require("../classes/util");

const TITLES = {
  administration: "⚙ Administration", fun: "🎮 Fun", levels: "📜 Levels", owner: "🔒 Owner",
  utility: "🛠 Utility", images: ":frame_photo: Images", gameinfo: ":video_game: GameInfo",
};

module.exports = {
  name: "help",
  description: "Shows all available bot commands.",
  usage: "[category or command]",
  async execute(message, args, client) {
    const data = await Guild.findOne({ guildID: message.guild.id }).lean();
    const prefix = data?.prefix ?? process.env.prefix;
    const hint = `Use \`${prefix} help\` followed by a command name to get more additional information on a command. For example: \`${prefix} help ban\`.`;
    const footer = { text: `Requested by ${message.author.tag}`, iconURL: message.author.displayAvatarURL() };
    const query = args[0]?.toLowerCase();

    if (!query) {
      return message.channel.send({
        embeds: [
          new EmbedBuilder()
            .setTitle("📬 Need help? Here are all of my commands (make sure to give the bot admin perms to use all features):")
            .addFields(
              ...Object.entries(TITLES).map(([category, name]) => ({ name, value: `\`\`\`${prefix} help ${category}\`\`\`` })),
              { name: "🎵 Music and more", value: "Type `/` to see the slash commands, for example `/play`. `/help` lists all of them." }
            )
            .setDescription(hint)
            .setImage("attachment://banner.png")
            .setColor("#2F3136"),
        ],
        files: [{ attachment: asset("bot_long_banner.png"), name: "banner.png" }],
      });
    }

    if (Object.hasOwn(TITLES, query)) {
      const commands = [...client.commands.values()].filter((command) => command.category === query);
      const pages = chunk(commands, 15).map((part) =>
        new EmbedBuilder()
          .setTitle(TITLES[query])
          .addFields(part.map((command) => ({ name: command.name, value: truncate(command.description, 100), inline: true })))
          .setDescription(hint)
          .setFooter(footer)
          .setTimestamp()
          .setColor("#2F3136")
      );
      return paginate(message, pages);
    }

    const command = client.commands.get(query);
    if (!command) {
      const matches = suggest(message.client, message.member, prefix, args);
      const embed = new EmbedBuilder().setTitle(`Invalid command! Use \`${prefix} help\` for all of my commands!`).setColor("#FF0000");
      if (matches.length) embed.setDescription(`Did you mean ${matches.join(" or ")}?`);
      return message.channel.send({ embeds: [embed] });
    }
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle("Command Details:")
          .addFields(
            { name: "PREFIX:", value: `\`${prefix}\`` },
            { name: "COMMAND:", value: `\`${command.name}\`` },
            { name: "USAGE:", value: `\`${[prefix, command.name, command.usage].filter(Boolean).join(" ")}\`` },
            { name: "DESCRIPTION:", value: command.description },
            { name: "PERMISSION:", value: command.permission ? `\`${[command.permission].flat().join(", ")}\`` : "Everyone can use this command." }
          )
          .setFooter(footer)
          .setTimestamp()
          .setColor("#2F3136"),
      ],
    });
  },
};
