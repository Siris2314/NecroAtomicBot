const { EmbedBuilder, ApplicationCommandOptionType } = require("discord.js");
const { parseColor } = require("../../classes/util");

module.exports = {
    name:'createrole',
    description:'Create a Role',
    permission:"ManageRoles",
    options:[
        {
            name:'name',
            description:'The name of the role',
            type:ApplicationCommandOptionType.String,
            required:true
        },
        {
            name:'color',
            description:'The color of the role',
            type:ApplicationCommandOptionType.String,
            required:true
        },
        

    ],
  run: async (client, interaction) => {
    const name = interaction.options.getString("name");
    const color = parseColor(interaction.options.getString("color"));
    if (!color) return interaction.followUp("I do not know that color. Use a name such as red, or a hex code such as #ff0000.");
    const role = await interaction.guild.roles.create({ name, colors: { primaryColor: color } });
    await interaction.followUp({
      embeds: [new EmbedBuilder().setTitle("Role Created").setDescription(`Role ${role} created with the color ${color}`).setColor(color)],
    });
  },
};
