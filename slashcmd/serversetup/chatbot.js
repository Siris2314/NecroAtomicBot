const Schema = require("../../schemas/chatbot-channel");
const { toggle } = require("../../classes/options");

module.exports = {
  name: "chatbot",
  description: "Enable/Disable Chatbot in this channel",
  permission: "Administrator",
  options: [toggle("Enable/Disable Chatbot System")],
  run: async (client, interaction) => {
    const key = { Guild: interaction.guildId };
    if (interaction.options.getString("choice") === "enable") {
      await Schema.updateOne(key, { $set: { Channel: interaction.channelId } }, { upsert: true });
      return interaction.followUp("✅ ChatBot System Enabled in this channel. Start a message with `draw` to get a picture.");
    }
    const { deletedCount } = await Schema.deleteMany(key);
    return interaction.followUp(deletedCount ? "❌ ChatBot System Disabled" : "ChatBot System was never enabled");
  },
};
