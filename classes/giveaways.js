const { GiveawaysManager } = require("discord-giveaways");
const Giveaway = require("../schemas/giveaway");

class DatabaseGiveawaysManager extends GiveawaysManager {
  async getAllGiveaways() {
    return Giveaway.find().lean().exec();
  }
  async saveGiveaway(messageId, data) {
    await Giveaway.create(data);
    return true;
  }
  async editGiveaway(messageId, data) {
    await Giveaway.updateOne({ messageId }, data).exec();
    return true;
  }
  async deleteGiveaway(messageId) {
    await Giveaway.deleteOne({ messageId }).exec();
    return true;
  }
}

/** Started by the ready event, once the database is connected. */
const createGiveawaysManager = (client) =>
  new DatabaseGiveawaysManager(
    client,
    { default: { botsCanWin: false, embedColor: "#FF0000", embedColorEnd: "#000000", reaction: "🎉" } },
    false
  );

const MESSAGES = {
  giveaway: "🎉🎉 **GIVEAWAY** 🎉🎉",
  giveawayEnded: "🎉🎉 **GIVEAWAY ENDED** 🎉🎉",
  drawing: "Drawing: {timestamp}",
  dropMessage: "Be the first to react with 🎉 !",
  inviteToParticipate: "React with 🎉 to participate!",
  winMessage: "Congratulations, {winners}! You won **{this.prize}**!\n{this.messageURL}",
  embedFooter: "{this.winnerCount} winner(s)",
  noWinner: "Giveaway cancelled, no valid participations.",
  hostedBy: "Hosted by: {this.hostedBy}",
  winners: "Winner(s):",
  endedAt: "Ended at",
};

/** The giveaway of this server that was named by its message id or prize; answers the interaction when there is none. */
async function findGiveaway(client, interaction) {
  const query = interaction.options.getString("giveaway").trim();
  const giveaways = client.giveawaysManager.giveaways.filter((giveaway) => giveaway.guildId === interaction.guildId);
  const giveaway = giveaways.find((entry) => entry.messageId === query) ?? giveaways.findLast((entry) => entry.prize === query);
  if (!giveaway) await interaction.followUp({ content: `Unable to find a giveaway for \`${query}\`.`, allowedMentions: { parse: [] } });
  return giveaway ?? null;
}

module.exports = { createGiveawaysManager, findGiveaway, MESSAGES };
