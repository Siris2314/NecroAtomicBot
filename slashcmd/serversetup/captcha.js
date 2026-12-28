const { EmbedBuilder, ApplicationCommandOptionType } = require("discord.js");
const Schema = require("../../schemas/captcha");

module.exports = {
  name: "captcha",
  description: "Turns Captcha Verification for new members on, or off when it is already on",
  permission: "Administrator",
  options: [
    { name: "role", description: "Role to be given to users who pass the captcha", type: ApplicationCommandOptionType.Role, required: true },
  ],
  run: async (client, interaction) => {
    const role = interaction.options.getRole("role");
    const key = { Guild: interaction.guildId };
    const embed = new EmbedBuilder().setColor("Blurple");
    const icon = client.user.displayAvatarURL();

    const data = await Schema.findOne(key).lean();
    if ((data?.Role?.id ?? data?.Role) === role.id) {
      await Schema.deleteMany(key);
      embed.setAuthor({ name: "Captcha Disabled", iconURL: icon }).setDescription("New members do not get a captcha any more");
    } else {
      if (role.managed || role.position >= interaction.guild.members.me.roles.highest.position) {
        return interaction.followUp("I cannot give that role. My own role has to be above it.");
      }
      await Schema.updateOne(key, { $set: { Role: role.id } }, { upsert: true });
      embed
        .setAuthor({ name: "Captcha Setup Done", iconURL: icon })
        .setDescription(`Captcha's Will Be Sent To Users when joining the server. They get ${role} after solving it.`);
    }
    await interaction.followUp({ embeds: [embed] });
  },
};
