const { EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { COLOR, bold, count, note, problem, safe } = require("../../classes/music/embeds");
const library = require("../../classes/music/library");
const paginate = require("../../classes/paginator");
const { chunk, formatSeconds } = require("../../classes/util");

const PAGE_SIZE = 15;

module.exports = {
  name: "library",
  description: "Keeps your own audio files, so that /play uses them. Adding and removing needs Manage Server",
  usage: "<prefix> library, or <prefix> library add (attach audio files), or <prefix> library remove <number>",
  async execute(message, [action = "list", number]) {
    const reply = (embed) => message.reply({ embeds: [embed], allowedMentions: { parse: [], repliedUser: false } });
    const isManager = message.member.permissions.has(PermissionFlagsBits.ManageGuild);
    const guildId = message.guild.id;

    if (["add", "remove"].includes(action.toLowerCase()) && !isManager) {
      return reply(problem("Only members with the Manage Server permission can change the library."));
    }

    if (action.toLowerCase() === "add") {
      const files = [...message.attachments.values()];
      if (!files.length) return reply(problem("Attach one or more audio files to the same message. Only upload music that you may use."));
      const lines = [];
      for (const file of files) {
        try {
          const { Name } = await library.add(guildId, file, message.author.id);
          lines.push(`💾 Saved ${bold(Name)}`);
        } catch (error) {
          if (error.constructor.name !== "UserError") console.error("[library]", error);
          lines.push(`⚠️ ${safe(file.name, 100)}: ${error.constructor.name === "UserError" ? safe(error.message, 300) : "I could not save this file."}`);
        }
      }
      return reply((lines.some((line) => line.startsWith("💾")) ? note : problem)(lines.join("\n")));
    }

    const songs = await library.list(guildId);
    if (action.toLowerCase() === "remove") {
      const song = /^\d+$/.test(number ?? "") ? songs[Number(number) - 1] : undefined;
      if (!song) return reply(problem("Give the number of a song from the library list, such as `library remove 2`."));
      await library.remove(song);
      return reply(note(`🗑️ Removed ${bold(song.Name)} from the library`));
    }

    if (!songs.length) return reply(note("The library is empty. A member with Manage Server can add songs: send `library add` with audio files attached."));
    const size = songs.reduce((sum, song) => sum + song.Size, 0) / 1024 / 1024;
    return paginate(
      message,
      chunk(songs, PAGE_SIZE).map((part, page) =>
        new EmbedBuilder()
          .setColor(COLOR)
          .setAuthor({ name: "💾 Music library" })
          .setDescription(part.map((song, index) => `\`${page * PAGE_SIZE + index + 1}.\` ${safe(song.Name, 150)}${song.Seconds ? ` · \`${formatSeconds(song.Seconds)}\`` : ""}`).join("\n"))
          .setFooter({ text: `${count(songs.length)}  •  ${size.toFixed(1)} of 500 MB  •  Play one with /play` })
      )
    );
  },
};
