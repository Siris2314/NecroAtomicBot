const { EmbedBuilder, ApplicationCommandOptionType } = require("discord.js");
const { parseCustomEmojis } = require("../../classes/util");

module.exports = {
    name:'stealemote',
    description:'Steal Emote from Other Servers',
    permission:"ManageGuildExpressions",
    options:[
        {
            name:'emote',
            description:'Emote to steal',
            type:ApplicationCommandOptionType.String,
            required:true
        },
        {
            name:'name',
            description:'Set a name for the stolen emote',
            type:ApplicationCommandOptionType.String,
            required:true
        }
    ],
  run: async (client, interaction) => {
    const [emoji] = parseCustomEmojis(interaction.options.getString("emote"));
    const name = interaction.options.getString("name").replace(/\W/g, "").slice(0, 32);
    if (!emoji) return interaction.followUp("Please give a custom emoji of another server");
    if (name.length < 2) return interaction.followUp("The name needs at least 2 letters or numbers");
    const created = await interaction.guild.emojis.create({ attachment: emoji.url, name });
    await interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setTitle("Emoji Added")
          .setImage(created.imageURL())
          .setDescription(`Emoji **${created.name}** was added`)
          .setTimestamp()
          .setColor("Random"),
      ],
    });
  },
};
