const { EmbedBuilder } = require("discord.js");
const Schema = require("../../schemas/starboard");
const { toggle } = require("../../classes/options");

module.exports = {
  name: "starboard",
  description: "Configure Starboard System",
  permission: "Administrator",
  options: [toggle("Enable/Disable Starboard System")],
  run: async (client, interaction) => {
    const key = { Guild: interaction.guildId };
    const data = await Schema.findOne(key).lean();
    const embed = new EmbedBuilder().setTimestamp();

    if (interaction.options.getString("choice") === "enable") {
      embed.setColor("Green");
      if (data) {
        embed.setTitle("Starboard System Already Enabled").setDescription(`Starboard System is already enabled in <#${data.Channel}>`);
      } else {
        await Schema.create({ ...key, Channel: interaction.channelId });
        embed.setTitle("Starboard System Enabled").setDescription(`Starboard System has been enabled in ${interaction.channel}`);
      }
    } else {
      embed.setColor("Red");
      if (data) {
        await Schema.deleteMany(key);
        embed.setTitle("Starboard System Disabled").setDescription(`Starboard System has been disabled in <#${data.Channel}>`);
      } else {
        embed.setTitle("Starboard System Not Enabled").setDescription("Starboard System is not enabled in this server");
      }
    }
    await interaction.followUp({ embeds: [embed] });
  },
};
