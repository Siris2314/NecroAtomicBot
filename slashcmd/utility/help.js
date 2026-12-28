const { ApplicationCommandOptionType } = require("discord.js");
const Guild = require("../../schemas/Guild");
const { sendHelp } = require("../../classes/helpmenu");

module.exports = {
  name: "help",
  description: "Shows all commands, or how to use one of them",
  options: [
    {
      name: "command",
      description: "A command or category, for example play or music",
      type: ApplicationCommandOptionType.String,
      maxLength: 50,
    },
  ],
  run: async (client, interaction) => {
    const data = await Guild.findOne({ guildID: interaction.guildId }).lean();
    await sendHelp({
      client, member: interaction.member, prefix: data?.prefix ?? process.env.prefix ?? "!necro",
      query: interaction.options.getString("command")?.trim(),
      send: (payload) => interaction.followUp(payload),
    });
  },
};
