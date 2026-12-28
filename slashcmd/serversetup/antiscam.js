const { ApplicationCommandOptionType } = require("discord.js");
const Schema = require("../../schemas/antiscam");
const { toggle } = require("../../classes/options");

module.exports = {
  name: "antiscam",
  description: "Enables Anti-Scam System, Prevents Usage of Scam Links",
  permission: "Administrator",
  options: [
    toggle("Enable/Disable Scam System"),
    {
      name: "punishment",
      description: "Punishment for sending Scam links",
      type: ApplicationCommandOptionType.String,
      required: false,
      choices: ["warn", "mute", "kick", "ban"].map((name) => ({ name, value: name })),
    },
  ],
  run: async (client, interaction) => {
    const key = { Guild: interaction.guildId };
    if (interaction.options.getString("choice") === "enable") {
      const Punishment = interaction.options.getString("punishment") ?? "warn";
      await Schema.updateOne(key, { $set: { Punishment } }, { upsert: true });
      return interaction.followUp(`✅ Anti-Scam System Enabled (punishment: ${Punishment})`);
    }
    const { deletedCount } = await Schema.deleteMany(key);
    return interaction.followUp(deletedCount ? "❌ Anti-Scam System Disabled" : "Anti-Scam System Was Never Enabled");
  },
};
