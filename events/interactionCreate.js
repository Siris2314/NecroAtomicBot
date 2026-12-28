const { Events, MessageFlags } = require("discord.js");
const Polls = require("../schemas/poll");
const ButtonRoles = require("../schemas/buttonrr");
const ReactionRoles = require("../schemas/reactionRoles");
const Blacklist = require("../schemas/blacklist-server");

async function runCommand(client, interaction) {
  const command = client.slashCommands.get(interaction.commandName);
  await interaction.deferReply();
  // The commands answer an interaction that is already deferred, where reply() is not allowed any more.
  interaction.reply = (options) => interaction.followUp(options);
  if (!command) return interaction.followUp("Error Interacting With Slash Commands");
  if (!interaction.inCachedGuild()) return interaction.followUp("Commands only work inside a server.");
  if (await Blacklist.exists({ Server: interaction.guildId })) {
    return interaction.followUp("Cannot use commands as owner has blacklisted this server");
  }

  const required = [command.permission ?? command.permissions ?? []].flat();
  if (required.length && !interaction.memberPermissions.has(required)) {
    return interaction.followUp("You do not have perms to run this command");
  }

  try {
    await command.run(client, interaction);
  } catch (error) {
    console.error(`Error in /${interaction.commandName}:`, error);
    const reason = error.code === 50013 || error.code === 50001 ? "I am missing a permission for that." : "Something went wrong while running this command.";
    await interaction.followUp({ content: reason, flags: MessageFlags.Ephemeral }).catch(() => {});
  }
  return undefined;
}

/** A press adds the vote, a second press takes it back. */
async function vote(interaction) {
  const entry = { number: interaction.customId.slice(4), user: interaction.user.id };
  const removed = await Polls.updateOne({ messageId: interaction.message.id, users: entry }, { $pull: { users: entry } });
  if (!removed.modifiedCount) {
    const added = await Polls.updateOne({ messageId: interaction.message.id }, { $addToSet: { users: entry } });
    if (!added.matchedCount) return interaction.reply({ content: "This poll is over.", flags: MessageFlags.Ephemeral });
  }
  const poll = await Polls.findOne({ messageId: interaction.message.id }).lean();
  const rows = interaction.message.components.map((row) => row.toJSON());
  for (const button of rows.flatMap((row) => row.components)) {
    const number = button.custom_id.slice(4);
    button.label = String(poll.users.filter((user) => user.number === number).length);
  }
  return interaction.update({ components: rows });
}

async function toggleRole(interaction, roleId) {
  const { member, guild } = interaction;
  const role = guild.roles.cache.get(roleId);
  const answer = (content) => interaction.reply({ content, flags: MessageFlags.Ephemeral });
  if (!role) return answer("That role does not exist any more");
  try {
    if (member.roles.cache.has(roleId)) {
      await member.roles.remove(role);
      return answer(`${role.name} has been removed from you`);
    }
    await member.roles.add(role);
    return answer(`${role.name} has been given to you`);
  } catch {
    return answer(`I cannot change the role ${role.name}. My own role has to be above it.`);
  }
}

async function handleButton(client, interaction) {
  if (/^poll\d+$/.test(interaction.customId)) return vote(interaction);
  if (interaction.customId.startsWith("music:")) return client.player.handleButton(interaction);

  const emoji = interaction.component?.emoji;
  if (!emoji) return undefined;
  const menu = await ButtonRoles.findOne({ message: interaction.message.id }).lean();
  const entry = menu?.roles.find((role) => role.emoji === emoji.id || role.emoji === emoji.name);
  return entry && toggleRole(interaction, entry.role);
}

module.exports = {
  name: Events.InteractionCreate,
  async execute(client, interaction) {
    if (interaction.isChatInputCommand() || interaction.isContextMenuCommand()) return runCommand(client, interaction);
    if (!interaction.inCachedGuild()) return undefined;
    if (interaction.isButton()) return handleButton(client, interaction);
    if (interaction.isStringSelectMenu() && interaction.customId === "reaction-roles") {
      const [roleId] = interaction.values;
      // Only roles that an admin put on the panel can be taken from it.
      const data = await ReactionRoles.findOne({ guildId: interaction.guildId }).lean();
      if (!data?.roles.some((role) => role.roleId === roleId)) {
        return interaction.reply({ content: "That role is not available any more", flags: MessageFlags.Ephemeral });
      }
      return toggleRole(interaction, roleId);
    }
    return undefined;
  },
};
