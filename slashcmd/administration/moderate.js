const { ActionRowBuilder, ButtonBuilder, EmbedBuilder, ApplicationCommandOptionType, MessageFlags, ButtonStyle } = require("discord.js");
const { problem } = require("../../classes/moderation");
const { mute, unmute } = require("../../classes/mutes");

const ACTIONS = {
  kick: {
    label: "Kick", emoji: "👢", permission: "KickMembers",
    run: async (member, reason) => {
      await member.kick(reason);
      return `Successfully kicked ${member} for \`${reason}\``;
    },
  },
  ban: {
    label: "Ban", emoji: "🔨", permission: "BanMembers",
    run: async (member, reason) => {
      await member.ban({ reason });
      return `Successfully banned ${member} for \`${reason}\``;
    },
  },
  mute: {
    label: "Mute", emoji: "🔇", permission: "ManageRoles",
    run: async (member) => ((await mute(member)) ? `Successfully muted ${member}.` : `:x: ${member} already has the mute role.`),
  },
  unmute: {
    label: "Unmute", emoji: "🔊", permission: "ManageRoles",
    run: async (member, reason, guild) =>
      (await unmute(guild, member.id)) ? `Successfully unmuted ${member}.` : `:x: ${member} does not have the mute role.`,
  },
};

module.exports = {

    name: 'moderate',
    description: 'Moderates a user',
    permission: 'KickMembers',
    options: [
        {
            name: 'user',
            description: 'The user to moderate',
            type: ApplicationCommandOptionType.User,
            required: true
        },
        {
            name: 'reason',
            description: 'The reason for moderation',
            type: ApplicationCommandOptionType.String,
            required: false
        }
    ],
  run: async (client, interaction) => {
    const { guild, options } = interaction;
    const member = options.getMember("user");
    const reason = options.getString("reason") || "No reason specified.";
    const error = problem(interaction.member, member, "moderate");
    if (error) return interaction.followUp(error);

    const buttons = (disabled) =>
      new ActionRowBuilder().addComponents(
        Object.entries(ACTIONS).map(([id, { label, emoji }]) =>
          new ButtonBuilder().setCustomId(id).setLabel(label).setEmoji(emoji).setStyle(ButtonStyle.Danger).setDisabled(disabled)
        )
      );
    const embed = (text) => new EmbedBuilder().setColor(client.color.invis).setDescription(text);
    const message = await interaction.followUp({ embeds: [embed("Please choose an action.")], components: [buttons(false)] });

    const collector = message.createMessageComponentCollector({ time: 30_000 });
    collector.on("collect", async (i) => {
      try {
        if (i.user.id !== interaction.user.id) {
          await i.reply({ content: "Only the person who ran the command can use the buttons.", flags: MessageFlags.Ephemeral });
          return;
        }
        const action = ACTIONS[i.customId];
        if (!i.memberPermissions.has(action.permission)) {
          await i.reply({ content: `:x: You need the \`${action.permission}\` permission for this.`, flags: MessageFlags.Ephemeral });
          return;
        }
        await i.deferUpdate();
        const result = await action.run(member, reason, guild);
        await message.edit({ embeds: [embed(result)] });
      } catch (failure) {
        console.error("Moderate:", failure.message);
        await i.followUp({ content: `That did not work: ${failure.message}`, flags: MessageFlags.Ephemeral }).catch(() => {});
      }
    });
    collector.on("end", () => message.edit({ components: [buttons(true)] }).catch(() => {}));
  },
};
