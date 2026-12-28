const { confirm } = require("../../classes/moderation");

module.exports = {
  name: "nuke",
  description: "Nukes a channel",
  permission: "Administrator",
  run: async (client, interaction) => {
    const { channel } = interaction;
    if (channel.isThread()) return interaction.followUp("Threads cannot be nuked");
    const { confirmed, finish } = await confirm(interaction, `This deletes ${channel} with all its messages. Continue?`);
    if (!confirmed) return undefined;
    try {
      const copy = await channel.clone({ position: channel.rawPosition });
      await channel.delete(`Nuked by ${interaction.user.username}`);
      await copy.send("Channel Has Been Nuked");
    } catch (error) {
      console.error("Nuke:", error.message);
      await finish("Something went wrong. I need the Manage Channels permission, and rule channels cannot be deleted.", "Red").catch(() => {});
    }
    return undefined;
  },
};
