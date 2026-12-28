const { ActivityType, Events } = require("discord.js");
const Filters = require("../schemas/FilterDB");
const MemberCount = require("../schemas/member-count");
const { runTimers } = require("../classes/mutes");
const ytdlp = require("../classes/music/ytdlp");

const STATUSES = ["Multi-Purpose Bot", "Watching Over Everyone", `run ${process.env.prefix || "!necro"}`, "/help for slash commands"];

/** Runs a task now and then, without letting one failure stop the bot. */
function every(milliseconds, task) {
  const run = () => Promise.resolve().then(task).catch((error) => console.error("Background task failed:", error));
  run();
  setInterval(run, milliseconds);
}

async function updateMemberCounts(client) {
  for (const data of await MemberCount.find()) {
    const guild = client.guilds.cache.get(data.Guild);
    const channel = guild?.channels.cache.get(data.Channel);
    if (!channel || Number(data.Member) === guild.memberCount) continue;
    try {
      await channel.setName(`Members: ${guild.memberCount}`);
      data.Member = String(guild.memberCount);
      await data.save();
    } catch (error) {
      console.error(`Could not update the member count of ${guild.name}:`, error.message);
    }
  }
}

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    console.log(
      `Logged in as ${client.user.tag}: ${client.guilds.cache.size} servers, ` +
        `${client.commands.size} prefix commands, ${client.slashCommands.size} slash commands`
    );

    for (const { Guild, Words, Log } of await Filters.find().lean()) {
      client.filters.set(Guild, Words);
      client.filtersLog.set(Guild, Log);
    }

    await client.giveawaysManager._init();

    let index = 0;
    every(60_000, () => {
      const status = STATUSES[index++ % STATUSES.length];
      client.user.setPresence({ activities: [{ name: status, state: status, type: ActivityType.Custom }], status: "dnd" });
    });
    every(15 * 60_000, () => updateMemberCounts(client)); // Discord allows two renames per ten minutes
    every(20_000, () => runTimers(client));
    every(6 * 60 * 60_000, () => ytdlp.ensure());

    const commands = client.slashCommands.map(({ name, description, options, type, permission, permissions, nsfw }) => ({
      name, description, options, type, nsfw,
      defaultMemberPermissions: [permission ?? permissions ?? []].flat().length ? [permission ?? permissions].flat() : undefined,
      contexts: [0], // servers only
    }));
    await client.application.commands.set(commands);
    console.log(`Registered ${commands.length} slash commands`);
  },
};
