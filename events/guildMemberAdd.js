const { EmbedBuilder, Events } = require("discord.js");
const AntiAlt = require("../schemas/anti-alt");
const AntiRaid = require("../schemas/antiraid");
const AutoRole = require("../schemas/autorole");
const Banner = require("../schemas/custom-welcome");
const Captcha = require("../schemas/captcha");
const Muted = require("../schemas/mute");
const WelcomeChannel = require("../schemas/welcomeChannel");
const WelcomeMessage = require("../schemas/welcomeMessage");
const { createCaptcha } = require("../classes/captcha");
const { findMuteRole } = require("../classes/mutes");
const { welcomeCard } = require("../classes/welcome");

const DAY = 24 * 60 * 60_000;

/** Raid mode: everybody who joins is removed again. */
async function handleRaid(member) {
  if (!(await AntiRaid.exists({ Guild: member.guild.id }))) return false;
  const reason = "Anti-raidmode activated";
  await member
    .send({
      embeds: [
        new EmbedBuilder()
          .setTitle("Server Under Lockdown")
          .setDescription(`You have been kicked from **${member.guild.name}** with reason: **${reason}**`)
          .setColor("Red"),
      ],
    })
    .catch(() => {});
  await member.kick(reason);
  return true;
}

/** @returns {Promise<boolean>} true when the member was removed */
async function handleAlt(member) {
  const data = await AntiAlt.findOne({ Guild: member.guild.id }).lean();
  if (!data || Date.now() - member.user.createdTimestamp >= Number(data.Days) * DAY) return false;

  const option = data.Option?.toLowerCase();
  const age = `Account created <t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`;
  await member.send("Alt Account Detected").catch(() => {});
  const embed = new EmbedBuilder().setColor("Random").setTimestamp();
  if (option === "kick") {
    await member.kick("Alt account");
    embed.setTitle("Alt Account Detected(Kick Option)").setDescription(`Member ${member.id}, Kicked due to detection of alt account - ${age}`);
  } else if (option === "ban") {
    await member.ban({ reason: "Alt account" });
    embed.setTitle("Alt Account Detected(Ban Option)").setDescription(`Member ${member.id}, Ban due to detection of alt account - ${age}`);
  } else {
    embed.setTitle("Alt Account Detected(Warning)").setDescription(`:warning: Alt Account has been detected: ${member} - ${age}`);
  }
  await member.guild.channels.cache.get(data.Channel)?.send({ embeds: [embed] });
  return option === "kick" || option === "ban";
}

async function restoreMute(member) {
  if (!(await Muted.exists({ Guild: member.guild.id, Users: member.id }))) return;
  const role = await findMuteRole(member.guild);
  if (role) await member.roles.add(role);
}

async function giveAutoRole(member) {
  const data = await AutoRole.findOne({ Guild: member.guild.id }).lean();
  const role = member.guild.roles.cache.get(data?.Role);
  if (role) await member.roles.add(role);
}

async function sendWelcomeMessage(member) {
  const data = await WelcomeMessage.findOne({ Guild: member.guild.id }).lean();
  const channel = member.guild.channels.cache.get(data?.Channel);
  if (!channel) return;
  const replacements = {
    "{user}": `${member}`,
    "{server}": member.guild.name,
    "{count}": String(member.guild.memberCount),
    "{rules}": data.RulesChannel ? `<#${data.RulesChannel}>` : "",
    "{roles}": data.RolesChannel ? `<#${data.RolesChannel}>` : "",
    "{mods}": data.ModeratorTag ? `<@&${data.ModeratorTag}>` : "",
    "{admins}": data.AdminTag ? `<@&${data.AdminTag}>` : "",
  };
  const text = data.Message.replace(/\{\w+\}/g, (key) => replacements[key] ?? key).replaceAll("\\n", "\n");
  await channel.send(text.slice(0, 2000));
}

async function sendWelcomeCard(member) {
  const [banner, simple] = await Promise.all([
    Banner.findOne({ Guild: member.guild.id }).lean(),
    WelcomeChannel.findOne({ Guild: member.guild.id }).lean(),
  ]);
  const channel = member.guild.channels.cache.get(banner?.Channel ?? simple?.Channel);
  if (!channel) return;
  await channel.send({ files: [{ attachment: await welcomeCard(member, banner ?? {}), name: "Welcome.png" }] });
}

async function verify(member) {
  const data = await Captcha.findOne({ Guild: member.guild.id }).lean();
  if (!data) return;
  // Older versions stored the whole role instead of its id.
  const role = member.guild.roles.cache.get(data.Role?.id ?? data.Role);
  if (!role) return;
  const { text, image } = createCaptcha();
  const question = await member
    .send({
      content: `Please answer the following Captcha to make sure you are not a bot. You have five minutes.`,
      files: [{ attachment: image, name: "captcha.png" }],
    })
    .catch(() => null);
  if (!question) return;

  const collector = question.channel.createMessageCollector({
    filter: (message) => message.author.id === member.id,
    time: 5 * 60_000,
    max: 10,
  });
  collector.on("collect", async (message) => {
    try {
      if (message.content.trim().toUpperCase() !== text) {
        await member.send(":x: Wrong Captcha Answer");
        return;
      }
      collector.stop("solved");
      await member.roles.add(role);
      await member.send(`Thank you for verifying, welcome to ${member.guild.name}`);
    } catch (error) {
      console.error("Captcha:", error.message);
    }
  });
  collector.on("end", (_, reason) => {
    if (reason !== "solved") member.send("The captcha is over. Leave and join the server again to get a new one.").catch(() => {});
  });
}

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(client, member) {
    if (await handleRaid(member)) return;
    if (await handleAlt(member)) return;
    const results = await Promise.allSettled([
      restoreMute(member), giveAutoRole(member), sendWelcomeMessage(member), sendWelcomeCard(member),
      member.user.bot ? undefined : verify(member),
    ]);
    for (const { reason } of results.filter((result) => result.status === "rejected")) {
      console.error(`Welcoming a member of ${member.guild.name}:`, reason.message);
    }
  },
};
