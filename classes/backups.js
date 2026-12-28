const fs = require("node:fs");
const path = require("node:path");
const backup = require("discord-backup");
const { EmbedBuilder } = require("discord.js");
const { confirm, notify } = require("./moderation");

const FOLDER = path.resolve(process.env.DATA_DIR || "data", "backups");
fs.mkdirSync(FOLDER, { recursive: true });
backup.setStorageFolder(FOLDER);

/**
 * Creates, shows, loads or deletes a server backup, for the slash command and the prefix command.
 * @param {any} target the message or the interaction
 * @param {"create" | "info" | "load" | "delete"} command
 * @param {string} [backupId]
 */
async function handleBackup(target, command, backupId = "") {
  const { guild } = target;
  const user = target.user ?? target.author;
  const answer = (payload) => (typeof target.followUp === "function" ? target.followUp(payload) : target.channel.send(payload));
  const embed = (text) =>
    new EmbedBuilder().setAuthor({ name: user.username, iconURL: user.displayAvatarURL() }).setDescription(text).setColor("Red");
  if (user.id !== guild.ownerId) return answer("Only owner of this server can use this command");

  if (command === "create") {
    const { confirmed, finish } = await confirm(target, "Are you sure you want to create a backup!?");
    if (!confirmed) return undefined;
    await finish("Creating the backup. This can take a few minutes.");
    const data = await backup.create(guild, { jsonBeautify: true, saveImages: "base64", maxMessagesPerChannel: 5 });
    const sent = await notify(user, {
      embeds: [embed(`New Backup Created\n> **Backup ID**: \`${data.id}\`\n> **Guild Name**: ${guild.name}`)],
    });
    return finish(sent ? "Backup Has Been Created, Check your dms!" : `Backup Has Been Created. Your DMs are closed, so here is the id: \`${data.id}\``);
  }

  // The id becomes part of a file name, so nothing but numbers is accepted.
  const id = backupId.trim();
  const infos = /^\d+$/.test(id) ? await backup.fetch(id).catch(() => null) : null;
  if (!infos) return answer({ embeds: [embed(id ? `No backup found for ${id.slice(0, 100)}` : "You must specify a valid backup ID")] });

  if (command === "info") {
    const created = Math.floor(infos.data.createdTimestamp / 1000);
    return answer({
      embeds: [
        embed(`**Back Up Info**\n> Backup ID: ${infos.id} \n> Server ID: ${infos.data.guildID} \n> Backup Size: ${infos.size} kb \n> Backup Created At: <t:${created}:F>`),
      ],
    });
  }

  if (command === "delete") {
    if (infos.data.guildID !== guild.id) return answer({ embeds: [embed("That backup belongs to another server")] });
    await backup.remove(id);
    return answer({ embeds: [embed("Backup Deleted!")] });
  }

  const { confirmed } = await confirm(
    target,
    "Are you sure you want to load the backup!?\nThis will delete all channels, roles, messages, emojis, bans etc.\nNONE OF THE MEMBERS WILL BE KICKED!"
  );
  if (!confirmed) return undefined;
  try {
    await backup.load(id, guild, { clearGuildBeforeRestore: true });
    await notify(user, { embeds: [embed(`The backup has been loaded into ${guild.name}`)] });
  } catch (error) {
    console.error("Backup:", error);
    await notify(user, {
      embeds: [embed(`The backup could not be loaded completely. Check that I have the Administrator permission and the highest role.\n${error.message ?? error}`)],
    });
  }
  return undefined;
}

module.exports = { handleBackup };
