const { ActionRowBuilder, EmbedBuilder, StringSelectMenuBuilder } = require("discord.js");
const { asset } = require("../../classes/canvas");
const { truncate } = require("../../classes/util");

const EMOJIS = { administration: "🛡️", fun: "🤡", giveaway: "🎉", music: "🎵", serversetup: "🔧", utility: "🛠️" };

module.exports = {
  name: "help",
  description: "Slash Help Command",
  run: async (client, interaction) => {
    const categories = [...new Set(client.slashCommands.map((command) => command.category))].sort();
    const menu = (disabled) => [
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("help-menu")
          .setPlaceholder("Please Select a Category")
          .setDisabled(disabled)
          .addOptions(categories.map((name) => ({ label: name, value: name, description: `Commands from ${name} category`, emoji: EMOJIS[name] })))
      ),
    ];
    const message = await interaction.followUp({
      embeds: [
        new EmbedBuilder().setDescription("Please Select A Category").setImage("attachment://banner.png").setThumbnail(client.user.displayAvatarURL()),
      ],
      files: [{ attachment: asset("bot_long_banner.png"), name: "banner.png" }],
      components: menu(false),
    });

    const collector = message.createMessageComponentCollector({ idle: 5 * 60_000 });
    collector.on("collect", (i) => {
      const [category] = i.values;
      const commands = client.slashCommands.filter((command) => command.category === category);
      const embed = new EmbedBuilder()
        .setTitle(`${category} ${EMOJIS[category] ?? ""}`)
        .setDescription(
          commands
            // Commands without a description are found by a right click on a message or a member.
            .map((command) => (command.description ? `**/${command.name}** ${truncate(command.description, 100)}` : `**${command.name}** (right click, Apps)`))
            .join("\n")
        );
      i.update({ embeds: [embed], files: [], attachments: [] }).catch(console.error);
    });
    collector.on("end", () => message.edit({ components: menu(true) }).catch(() => {}));
  },
};
