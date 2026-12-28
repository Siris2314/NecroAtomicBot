const Schema = require("../../schemas/welcomeMessage");
const { ApplicationCommandOptionType } = require("discord.js");

module.exports = {
  name: "setwelcome",
  description: "Sets a Welcome Message",
  permission: "Administrator",
  options: [
    {
      name:"welcomemessage",
      description:"The welcome message",
      type:ApplicationCommandOptionType.String,
      required:true
    },

    {
      name: "welcomechannel",
      description: "The channel that posts the message",
      type: ApplicationCommandOptionType.Channel,
      required: true,
    },
    {
      name: "ruleschannel",
      description: "The channel where the rules is be posted",
      type: ApplicationCommandOptionType.Channel,
      required: false,
    },
    {
      name: "roleschannel",
      description: "The channel to get react roles from",
      type: ApplicationCommandOptionType.Channel,
      required: false,
    },
    {
      name: "moderatortag",
      description: "Mods to be tagged",
      type: ApplicationCommandOptionType.Role,
      required: false,
    },
    {
      name: "admintag",
      description: "Admins to be tagged",
      type: ApplicationCommandOptionType.Role,
      required: false,
    },
  ],

  run: async (client, interaction) => {
    const { options } = interaction;
    const channel = options.getChannel("welcomechannel");
    await Schema.updateOne(
      { Guild: interaction.guild.id },
      {
        $set: {
          Channel: channel.id,
          RulesChannel: options.getChannel("ruleschannel")?.id ?? null,
          RolesChannel: options.getChannel("roleschannel")?.id ?? null,
          ModeratorTag: options.getRole("moderatortag")?.id ?? null,
          AdminTag: options.getRole("admintag")?.id ?? null,
          Message: options.getString("welcomemessage"),
        },
      },
      { upsert: true }
    );
    await interaction.followUp(
      `Welcome Message Set to ${channel}. You can use {user}, {server}, {count}, {rules}, {roles}, {mods} and {admins} in the text.`
    );
  },
};
