const { EmbedBuilder } = require("discord.js");
const Warnings = require("../schemas/warn");
const { chunk, truncate } = require("./util");

/** The warnings of a member as pages for the paginator. */
async function warningPages(guild, user) {
  const warnings = await Warnings.find({ userId: user.id, guildId: guild.id }).sort({ timestamp: 1 }).lean();
  const page = (color, text) => new EmbedBuilder().setTitle(`${user.tag}'s warnings`).setDescription(text).setColor(color);
  if (!warnings.length) return [page("Purple", `${user.tag} has no warnings in the server`)];
  return chunk(warnings, 5).map((part) =>
    page(
      "Green",
      part
        .map(({ _id, moderatorId, timestamp, reason }) =>
          [`warnId: ${_id}`, `Moderator: <@${moderatorId}>`, `Date: <t:${Math.floor(timestamp / 1000)}:D>`, `Reason: ${truncate(reason, 500)}`].join("\n")
        )
        .join("\n\n")
    )
  );
}

module.exports = { warningPages };
