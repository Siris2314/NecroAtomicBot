/** The member a prefix command is about: a mention or an id in the first argument. */
async function findMember(message, text) {
  const id = String(text ?? "").match(/\d{17,20}/)?.[0];
  if (!id) return null;
  return message.guild.members.fetch(id).catch(() => null);
}

/** The user behind a mention or an id, who does not have to be in the server. */
async function findUser(message, text) {
  const id = String(text ?? "").match(/\d{17,20}/)?.[0];
  return id ? message.client.users.fetch(id).catch(() => null) : null;
}

/** Why a role cannot be given or taken, or null when it can. */
function roleProblem(member, role) {
  const { guild } = member;
  if (!role) return "Please specify a role";
  if (role.managed || role.id === guild.id) return "That role cannot be given to members";
  if (role.comparePositionTo(guild.members.me.roles.highest) >= 0) return "That role is not below my own role";
  if (member.id !== guild.ownerId && role.comparePositionTo(member.roles.highest) >= 0) return "That role is not below your own role";
  return null;
}

module.exports = { findMember, findUser, roleProblem };
