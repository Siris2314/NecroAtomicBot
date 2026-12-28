const { Events } = require("discord.js");
const Guild = require("../schemas/Guild");

module.exports = {
  name: Events.GuildDelete,
  async execute(client, guild) {
    if (guild.available === false) return; // an outage, not a removal
    client.player.getQueue(guild.id)?.destroy();
    await Guild.deleteOne({ guildID: guild.id });
  },
};
