const { EmbedBuilder, ApplicationCommandOptionType } = require("discord.js");
const { isValidObjectId } = require("mongoose");
const Warnings = require("../../schemas/warn");
const paginate = require("../../classes/paginator");
const { problem, notify, confirm } = require("../../classes/moderation");
const { warningPages } = require("../../classes/warnings");

module.exports = {
  name: "warn",
  description: "advanced warning system",
  permission: "ManageMessages",
  options: [
    {
      name: "add",
      description: "add a warning to user",
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: "user",
          description: "user to add warn",
          type: ApplicationCommandOptionType.User,
          required: true,
        },
        {
          name: "reason",
          description: "reason to add",
          type: ApplicationCommandOptionType.String,
          required: false,
        },
      ],
    },
    {
      name: "check",
      description: "check your warnings or other",
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: "user",
          description: "user to see warnings.",
          type: ApplicationCommandOptionType.User,
          required: false,
        },
      ],
    },
    {
      name: "remove",
      description: "warn to remove",
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: "warnid",
          description: "warn id you want to remove",
          type: ApplicationCommandOptionType.String,
          required: true,
        },
      ],
    },
  ],
  run: async (client, interaction) => {
    const { guild, options, user: moderator } = interaction;
    const command = options.getSubcommand();

    if (command === "add") {
      const member = options.getMember("user");
      const reason = options.getString("reason") || "No reason";
      const error = problem(interaction.member, member, "warn");
      if (error) return interaction.followUp(error);
      const { confirmed, finish } = await confirm(interaction, `Are you sure you want to warn ${member.user.username}?`);
      if (!confirmed) return undefined;
      await Warnings.create({ userId: member.id, guildId: guild.id, moderatorId: moderator.id, reason, timestamp: Date.now() });
      await notify(member, `You have been warned in ${guild.name} for ${reason}`);
      return finish(`✅ User has been warned\n\nUser: ${member.user.tag}\nModerator: ${moderator.tag}\nReason: \`${reason}\` `);
    }

    if (command === "check") return paginate(interaction, await warningPages(guild, options.getUser("user") ?? moderator));

    const id = options.getString("warnid").trim();
    const warning = isValidObjectId(id) ? await Warnings.findOne({ _id: id, guildId: guild.id }) : null;
    if (!warning) {
      return interaction.followUp({
        embeds: [
          new EmbedBuilder()
            .setTitle("Error")
            .setDescription("The warn id you have provided is invalid")
            .addFields({ name: "WarnId:", value: id.slice(0, 1024) })
            .setColor("Red"),
        ],
      });
    }
    const { confirmed, finish } = await confirm(interaction, `Are you sure you want to remove the warning of <@${warning.userId}>?`);
    if (!confirmed) return undefined;
    await warning.deleteOne();
    const user = await client.users.fetch(warning.userId).catch(() => null);
    if (user) await notify(user, `One of your warnings in ${guild.name} has been removed`);
    return finish(`✅ User warn has been removed\n\nUser: <@${warning.userId}>\n\nWarn removed by: ${moderator.tag}`);
  },
};
