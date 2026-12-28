const decancer = require("decancer");
const { problem } = require("../../classes/moderation");
const { findMember } = require("../../classes/target");

module.exports = {
  name: "nick",
  description: [
    "Nick a user. You can use `%username%` to reset nickname",
    "You can use `%tag%` to get the username with the discriminator",
    "You can use `%id%` to get the id",
    "You can use `%oldNickname%` to get the old nickname",
    "You can use `%decancer_username%` to remove non-latin characters from the user's username",
    "You can use `%decancer_oldNickname%` to remove non-latin characters from member's old nickname",
  ].join("\n"),
  usage: "<prefix> nick @user <nickname>",
  permission: "ManageNicknames",
  async execute(message, args, client) {
    const member = await findMember(message, args[0]);
    if (!member) return message.channel.send("Specify a valid user or user ID");
    const template = args.slice(1).join(" ");
    if (!template) return message.channel.send("Specify a nickname");
    const error = member.id !== message.author.id && problem(message.member, member, "rename");
    if (error) return message.channel.send(error);

    const { user } = member;
    const values = {
      username: user.username,
      discriminator: user.discriminator,
      id: user.id,
      tag: user.tag,
      oldnickname: member.displayName,
      decancer_username: () => decancer(user.username).toString(),
      decancer_tag: () => decancer(user.tag).toString(),
      decancer_oldnickname: () => decancer(member.displayName).toString(),
    };
    const nickname = template
      .replace(/%(\w+)%/g, (text, key) => {
        const value = values[key.toLowerCase()] ?? text;
        return typeof value === "function" ? value() : value;
      })
      .slice(0, 32);
    if (member.nickname === nickname) return message.channel.send(`**${member.displayName}**'s nickname is already **${nickname}**`);
    try {
      await member.setNickname(nickname);
      await message.channel.send(`Successfully set **${user.tag}**'s nickname as **${nickname}**`);
    } catch (failure) {
      await message.channel.send(`An error occured trying to set ${user.tag}'s nickname.\n${failure.message}`);
    }
  },
};
